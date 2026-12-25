import assert from "node:assert";
import { once } from "node:events";

import { encode } from "@atproto/lex";
import {
  MetricReporter,
  TransactionManager,
} from "@repo/common/infrastructure";
import { test as base } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect, vi } from "vitest";
import type { WebSocket } from "ws";
import { WebSocketServer } from "ws";

import { IndexLabelService } from "../application/services/index-label-service.js";
import { IndexLabelUseCase } from "../application/use-cases/label/index-label-use-case.js";
import { InMemoryCursorStore } from "../infrastructure/cursor-store/cursor-store.in-memory.js";
import { AccountQuery } from "../infrastructure/queries/account-query/account-query.js";
import { LabelRepository } from "../infrastructure/repositories/label-repository/label-repository.js";
import { LabelSubscriber } from "./label-subscriber.js";

const label = (uri: string, val: string) => ({
  src: "did:plc:ar7c4by46qjdydhdevvrndac",
  uri,
  val,
  cts: "2026-01-01T00:00:00.000Z",
});

const labelsFrame = (body: {
  seq: number;
  labels: ReturnType<typeof label>[];
}) => Buffer.concat([encode({ op: 1, t: "#labels" }), encode(body)]);

const test = base.extend("moderation", async ({ db }, { onCleanup }) => {
  const cursorStore = new InMemoryCursorStore();
  const server = new WebSocketServer({ port: 0 });
  await once(server, "listening");
  const address = server.address();
  assert(typeof address === "object" && address);
  const url = `ws://localhost:${address.port}`;
  onCleanup(async () => {
    for (const client of server.clients) {
      client.close(1000);
    }
    await new Promise((resolve) => server.close(resolve));
  });

  return {
    cursorStore,
    url,
    connect: () => {
      const connection = new Promise<[WebSocket, URL]>((resolve) =>
        server.once("connection", (socket, req) =>
          resolve([socket, new URL(req.url ?? "", url)]),
        ),
      );
      const subscriber = new LabelSubscriber({
        metricReporter: new MetricReporter(),
        indexLabelUseCase: new IndexLabelUseCase(
          new IndexLabelService(new LabelRepository(), new AccountQuery()),
          new TransactionManager(db),
        ),
        cursorStore,
        env: { MODERATION_URL: url },
      });
      void subscriber.start();
      return connection;
    },
  };
});

describe("モデレーションサービスからのラベル受信", () => {
  test("subscribeLabels-1: 受け取ったラベルを1件ずつ保存する", async ({
    db,
    seed,
    moderation,
  }) => {
    const account = await seed.account("account");
    const [socket] = await moderation.connect();
    const labels = [
      label(account.did, "!takedown"),
      label(account.did, "spam"),
    ];
    socket.send(labelsFrame({ seq: 1, labels }));

    await vi.waitFor(async () => {
      const saved = await db.select().from(schema.labels);
      expect(saved).toEqual([
        expect.objectContaining({ uri: account.did, val: "!takedown" }),
        expect.objectContaining({ uri: account.did, val: "spam" }),
      ]);
    });
  });

  test("subscribeLabels-2: 最後に受け取ったラベルのseqを保存し、再接続時はその続きから受け取る", async ({
    moderation,
  }) => {
    const [firstSocket, firstUrl] = await moderation.connect();
    expect(firstUrl.searchParams.has("cursor")).toBe(false);

    firstSocket.send(
      labelsFrame({ seq: 42, labels: [label("did:plc:abc123", "!takedown")] }),
    );
    await vi.waitFor(async () =>
      expect(await moderation.cursorStore.getCursor(moderation.url)).toBe(42),
    );

    const [, secondUrl] = await moderation.connect();
    expect(secondUrl.searchParams.get("cursor")).toBe("42");
  });
});
