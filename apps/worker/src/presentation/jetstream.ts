import { setTimeout as sleep } from "node:timers/promises";

import { type Did, isDid } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import {
  Jetstream,
  type RawEvent,
  type RawRecordJson,
  websocketTransport,
} from "@bsky/jetstream";
import type { ILoggerManager, IMetricReporter } from "@repo/common/interface";
import {
  isSupportedCollection,
  SUPPORTED_COLLECTION_SCHEMAS,
} from "@repo/common/utils";

import type { ICursorStore } from "../application/interfaces/external/cursor-store.js";
import type { IndexCommitCommand } from "../application/use-cases/commit/index-commit-command.js";
import type { IndexCommitUseCase } from "../application/use-cases/commit/index-commit-use-case.js";
import type { UpsertIdentityCommand } from "../application/use-cases/identity/upsert-identity-command.js";
import type { UpsertIdentityUseCase } from "../application/use-cases/identity/upsert-identity-use-case.js";
import type { RefreshAccountRosterUseCase } from "../application/use-cases/roster/refresh-account-roster-use-case.js";
import { isAccountStatus } from "../domain/account.js";
import type { AccountRoster, StreamEvent } from "../domain/account-roster.js";
import type { Env } from "../shared/env.js";

type JetstreamEvent = Exclude<RawEvent<RawRecordJson>, { kind: "sync" }>;

const ROSTER_REFRESH_INTERVAL_MS = 60_000;
const CURSOR_SAVE_INTERVAL_MS = 5_000;
const RECONNECT_DELAY_MS = 1_000;
const DID_PATTERN = /did:[a-z]+:[a-zA-Z0-9._:%-]*[a-zA-Z0-9._-]/g;

const toMicroseconds = (time: string) => new Date(time).getTime() * 1000;

const streamEventFactory = (event: JetstreamEvent): StreamEvent => {
  if (event.kind !== "commit") {
    return { kind: event.kind, authorDid: event.did };
  }
  const record =
    event.commit.operation === "delete" ? null : event.commit.record;
  return {
    kind: "commit",
    authorDid: event.did,
    operation: event.commit.operation,
    collection: event.commit.collection,
    containedDids: (JSON.stringify(record).match(DID_PATTERN) ?? []).filter(
      (did): did is Did => isDid(did),
    ),
  };
};

export const indexCommitCommandFactory = (
  event: Extract<JetstreamEvent, { kind: "commit" }>,
): IndexCommitCommand => {
  const { commit } = event;
  const uri = AtUri.make(event.did, commit.collection, commit.rkey);
  if (commit.operation === "delete") {
    return {
      commit: { operation: commit.operation, uri },
      live: true,
      receivedAt: new Date(event.time),
    };
  }
  return {
    commit: {
      operation: commit.operation,
      uri,
      record: {
        uri,
        cid: commit.cid,
        json: commit.record,
        indexedAt: new Date(),
      },
    },
    live: true,
    receivedAt: new Date(event.time),
  };
};

const upsertIdentityCommandFactory = (
  event: Extract<JetstreamEvent, { kind: "identity" | "account" }>,
): UpsertIdentityCommand => {
  if (event.kind === "identity") {
    return { did: event.did, handle: event.identity.handle };
  }
  const { active, status } = event.account;
  if (active) {
    return { did: event.did, status: "active" };
  }
  return {
    did: event.did,
    status: status && isAccountStatus(status) ? status : undefined,
  };
};

export class JetstreamSubscriber {
  private readonly logger;

  constructor(
    private readonly deps: {
      loggerManager: ILoggerManager;
      metricReporter: IMetricReporter;
      accountRoster: AccountRoster;
      refreshAccountRosterUseCase: RefreshAccountRosterUseCase;
      indexCommitUseCase: IndexCommitUseCase;
      upsertIdentityUseCase: UpsertIdentityUseCase;
      cursorStore: ICursorStore;
      env: Pick<Env, "JETSTREAM_URL">;
    },
  ) {
    this.logger = deps.loggerManager.createLogger("JetstreamSubscriber");
  }

  private initializeMetrics() {
    for (const name of ["FutureCursor", "OutdatedCursor"]) {
      this.deps.metricReporter.initialize("worker_jetstream_info_total", {
        name,
      });
    }
    for (const collection of Object.keys(SUPPORTED_COLLECTION_SCHEMAS)) {
      for (const operation of ["create", "update", "delete"]) {
        this.deps.metricReporter.initialize("worker_records_indexed_total", {
          source: "jetstream",
          collection,
          operation,
        });
      }
    }
  }

  async start() {
    this.initializeMetrics();
    await this.refreshRoster();
    setInterval(() => {
      this.refreshRoster().catch((err: unknown) => {
        this.logger.error({ err }, "Failed to refresh account roster");
      });
    }, ROSTER_REFRESH_INTERVAL_MS).unref();
    this.logger.info(
      `Jetstream connection starting at ${this.deps.env.JETSTREAM_URL}`,
    );
    for (;;) {
      try {
        await this.subscribe();
      } catch (err) {
        this.logger.error({ err }, "Jetstream error occurred");
      }
      await sleep(RECONNECT_DELAY_MS);
    }
  }

  private async refreshRoster() {
    await this.deps.refreshAccountRosterUseCase.execute();
    for (const [kind, size] of Object.entries(this.deps.accountRoster.size)) {
      this.deps.metricReporter.set("worker_account_roster_size", {
        value: size,
        labels: { kind },
      });
    }
  }

  private async subscribe() {
    const url = this.deps.env.JETSTREAM_URL;
    const cursor = await this.deps.cursorStore.getCursor(url);
    const gap = { detected: false };
    let cursorSavedAt = 0;
    const events = new Jetstream(url).live({
      collections: Object.keys(SUPPORTED_COLLECTION_SCHEMAS).filter(
        isSupportedCollection,
      ),
      kinds: ["commit", "identity", "account"],
      cursor: {
        load: () => Promise.resolve(cursor),
        save: () => Promise.resolve(),
      },
      liveTransport: websocketTransport({
        onConnect: () => {
          this.deps.metricReporter.increment(
            "worker_jetstream_connections_total",
          );
        },
        onReconnect: (err, { attempt }) => {
          this.logger.warn({ err, attempt }, "Jetstream reconnecting");
        },
      }),
      raw: true,
      onError: () => {
        this.deps.metricReporter.increment(
          "worker_jetstream_frame_error_total",
        );
      },
      onInfo: (info) => {
        this.deps.metricReporter.increment("worker_jetstream_info_total", {
          name: info.name,
        });
        gap.detected ||= info.name === "OutdatedCursor";
      },
    });
    for await (const event of events) {
      this.deps.metricReporter.increment(
        "worker_jetstream_events_received_total",
        {
          kind: event.kind,
          collection: event.kind === "commit" ? event.commit.collection : "",
        },
      );
      this.deps.metricReporter.set("worker_jetstream_last_event_time_seconds", {
        value: new Date(event.time).getTime() / 1000,
      });
      this.deps.metricReporter.set("worker_jetstream_last_event_seq", {
        value: event.seq,
      });
      if (gap.detected && cursor !== undefined) {
        gap.detected = false;
        this.reportGap(cursor, event.time);
      }
      if (
        event.kind !== "sync" &&
        this.deps.accountRoster.passes(streamEventFactory(event))
      ) {
        await this.handle(event);
      }
      if (Date.now() - cursorSavedAt >= CURSOR_SAVE_INTERVAL_MS) {
        await this.deps.cursorStore.setCursor(url, toMicroseconds(event.time));
        cursorSavedAt = Date.now();
      }
    }
  }

  private async handle(event: JetstreamEvent) {
    if (event.kind === "commit") {
      const indexed = await this.deps.indexCommitUseCase.execute(
        indexCommitCommandFactory(event),
      );
      if (indexed) {
        this.deps.metricReporter.increment("worker_records_indexed_total", {
          source: "jetstream",
          collection: event.commit.collection,
          operation: event.commit.operation,
        });
      }
    } else {
      this.deps.metricReporter.increment("worker_events_identity_total", {
        source: "jetstream",
      });
      await this.deps.upsertIdentityUseCase.execute(
        upsertIdentityCommandFactory(event),
      );
    }
  }

  private reportGap(cursor: number, resumedAt: string) {
    this.deps.metricReporter.increment("worker_jetstream_gap_total");
    this.logger.warn(
      { from: new Date(cursor / 1000).toISOString(), to: resumedAt },
      "Jetstream events were lost because the cursor is older than the lookback window",
    );
  }
}
