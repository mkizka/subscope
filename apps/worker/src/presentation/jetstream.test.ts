import assert from "node:assert";
import { once } from "node:events";

import { asClassArgs } from "@gyaku/di";
import type { IMetricReporter } from "@repo/common/interface";
import { test as base } from "@repo/common-dev/db";
import {
  InMemoryDidCache,
  InMemoryDidResolver,
  InMemoryJobQueue,
  InMemoryJobScheduler,
} from "@repo/common-dev/in-memory";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect, vi } from "vitest";
import type { WebSocket } from "ws";
import { WebSocketServer } from "ws";

import { InMemoryCursorStore } from "../infrastructure/cursor-store/cursor-store.in-memory.js";
import { InMemoryLabelFetcher } from "../infrastructure/fetchers/label-fetcher.in-memory.js";
import { InMemoryTapClient } from "../infrastructure/tap-client/tap-client.in-memory.js";
import { createWorkerRegistry } from "../shared/registry.js";
import { testEnv } from "../shared/test-utils.js";
import { JetstreamSubscriber } from "./jetstream.js";

// prettier-ignore
const registry = createWorkerRegistry(testEnv)
  .replaceService("jobQueue", asClassArgs(InMemoryJobQueue))
  .replaceService("jobScheduler", asClassArgs(InMemoryJobScheduler))
  .replaceService("didCache", asClassArgs(InMemoryDidCache))
  .replaceService("didResolver", asClassArgs(InMemoryDidResolver))
  .replaceService("tapClient", asClassArgs(InMemoryTapClient))
  .replaceService("labelFetcher", asClassArgs(InMemoryLabelFetcher))
  .replaceService("cursorStore", asClassArgs(InMemoryCursorStore))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  .replaceValue("syncWorker", {} as never);

const NSID = "network.bsky.jetstream.subscribeEvents";
const cid = "bafyreie5737gdxlw5i64vzichcalba3z2v5n6icifvx5xytvske7mr3hpm";

let seq = 0;

const message = (type: string, payload: object) => ({
  $type: "message",
  payload: {
    $type: `${NSID}#${type}`,
    seq: ++seq,
    time: new Date().toISOString(),
    ...payload,
  },
});

const postEvent = (did: string, overrides: object = {}) =>
  message("commit", {
    did,
    operation: "create",
    collection: "app.bsky.feed.post",
    rkey: "3l3qo2vuowo2b",
    rev: "3l3qo2vutsw2b",
    cid,
    record: {
      $type: "app.bsky.feed.post",
      text: "hello",
      createdAt: "2026-01-01T00:00:00.000Z",
    },
    ...overrides,
  });

const followEvent = (did: string, subject: string) =>
  postEvent(did, {
    collection: "app.bsky.graph.follow",
    record: {
      $type: "app.bsky.graph.follow",
      subject,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  });

const test = base.extend("jetstream", async ({ db }, { onCleanup }) => {
  const services = await registry.replaceValue("db", db).resolve();
  const server = new WebSocketServer({ port: 0 });
  await once(server, "listening");
  const address = server.address();
  assert(typeof address === "object" && address);
  const url = `http://localhost:${address.port}`;
  onCleanup(async () => {
    for (const client of server.clients) {
      client.close(1000);
    }
    await new Promise((resolve) => server.close(resolve));
  });

  return {
    ...services,
    server,
    url,
    connect: (overrides: { metricReporter?: IMetricReporter } = {}) => {
      const connection = new Promise<[WebSocket, URL]>((resolve) =>
        server.once("connection", (socket, req) =>
          resolve([socket, new URL(req.url ?? "", url)]),
        ),
      );
      const subscriber = new JetstreamSubscriber({
        ...services,
        ...overrides,
        env: { JETSTREAM_URL: url },
      });
      void subscriber.start();
      return connection;
    },
    findPosts: (did: string) =>
      db.select().from(schema.posts).where(eq(schema.posts.accountDid, did)),
    findFollows: (did: string) =>
      db
        .select()
        .from(schema.follows)
        .where(eq(schema.follows.accountDid, did)),
    findAccount: async (did: string) => {
      const [found] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.did, did));
      return found;
    },
  };
});

const send = (socket: WebSocket, ...events: object[]) => {
  for (const event of events) socket.send(JSON.stringify(event));
};

describe("Jetstreamからのイベント受信", () => {
  test("jetstream-2: メンバーのレコードは保存しない", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket] = await jetstream.connect();

    // act
    send(socket, postEvent(member.did), postEvent(tracked.did));

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findPosts(tracked.did)).toHaveLength(1),
    );
    expect(await jetstream.findPosts(member.did)).toEqual([]);
  });

  test("jetstream-3: メンバー以外のレコードは、宛先にメンバーがいるものだけ保存する", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const other = await seed.account("other");
    const stranger = await seed.account("stranger");
    const [socket] = await jetstream.connect();

    // act
    send(
      socket,
      postEvent(other.did),
      followEvent(other.did, stranger.did),
      followEvent(other.did, member.did),
    );

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findFollows(other.did)).toEqual([
        expect.objectContaining({ subjectDid: member.did }),
      ]),
    );
    expect(await jetstream.findPosts(other.did)).toEqual([]);
  });

  test("jetstream-4: 保存済みのレコードが削除されたら削除する", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket] = await jetstream.connect();
    send(socket, postEvent(tracked.did));
    await vi.waitFor(async () =>
      expect(await jetstream.findPosts(tracked.did)).toHaveLength(1),
    );

    // act
    send(socket, postEvent(tracked.did, { operation: "delete" }));

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findPosts(tracked.did)).toEqual([]),
    );
  });

  test("jetstream-5: 追跡アカウントのハンドルを保存する", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket] = await jetstream.connect();

    // act
    send(
      socket,
      message("identity", {
        did: tracked.did,
        identity: { did: tracked.did, handle: "renamed.test" },
      }),
    );

    // assert
    await vi.waitFor(async () =>
      expect((await jetstream.findAccount(tracked.did))?.handle).toBe(
        "renamed.test",
      ),
    );
  });

  test("jetstream-6: 追跡アカウントの状態を保存する", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket] = await jetstream.connect();

    // act
    send(
      socket,
      message("account", {
        did: tracked.did,
        account: { did: tracked.did, active: false, status: "takendown" },
      }),
    );

    // assert
    await vi.waitFor(async () =>
      expect((await jetstream.findAccount(tracked.did))?.status).toBe(
        "takendown",
      ),
    );
  });

  test("jetstream-7: 止まっていた間のイベントは、再開したときに受け取る", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket, firstUrl] = await jetstream.connect();
    const time = "2026-01-01T00:00:00.000Z";

    // act
    send(socket, postEvent(tracked.did, { time }));
    await vi.waitFor(async () =>
      expect(await jetstream.cursorStore.getCursor(jetstream.url)).toBe(
        new Date(time).getTime() * 1000,
      ),
    );
    const [, secondUrl] = await jetstream.connect();

    // assert
    expect(firstUrl.searchParams.has("cursor")).toBe(false);
    expect(secondUrl.searchParams.get("cursor")).toBe(
      String(new Date(time).getTime() * 1000),
    );
  });

  test("jetstream-8: DBの障害で保存できなかったイベントは、受け取り直して保存する", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket] = await jetstream.connect();
    const event = postEvent(tracked.did);
    const reconnection = new Promise<WebSocket>((resolve) =>
      jetstream.server.once("connection", resolve),
    );
    vi.spyOn(jetstream.transactionManager, "transaction").mockRejectedValueOnce(
      new Error("db down"),
    );

    // act
    send(socket, event);
    send(await reconnection, event);

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findPosts(tracked.did)).toHaveLength(1),
    );
  });

  test.for([
    {
      name: "DBに入らない長さの値を含む",
      record: {
        embed: {
          $type: "app.bsky.embed.video",
          video: {
            $type: "blob",
            ref: { $link: cid },
            mimeType: "video/mp4",
            size: 1,
          },
          presentation: "a".repeat(17),
        },
      },
    },
    {
      name: "引用元をハンドルで指す",
      record: {
        embed: {
          $type: "app.bsky.embed.record",
          record: { uri: "at://alice.test/app.bsky.feed.post/1", cid },
        },
      },
    },
    {
      name: "DIDに似た不正な文字列を含む",
      record: { text: "did:plc:a%zz", createdAt: undefined },
    },
  ])(
    "jetstream-21: 保存できないレコードが届いても、その後のイベントを受け取る ($name)",
    async ({ record }, { seed, jetstream }) => {
      // arrange
      const member = await seed.member("member");
      const tracked = await seed.account("tracked");
      await member.follow(tracked);
      const [socket] = await jetstream.connect();

      // act
      send(
        socket,
        postEvent(tracked.did, {
          rkey: "unsavable",
          record: {
            $type: "app.bsky.feed.post",
            text: "hello",
            createdAt: "2026-01-01T00:00:00.000Z",
            ...record,
          },
        }),
        postEvent(tracked.did, { rkey: "next" }),
      );

      // assert
      await vi.waitFor(async () =>
        expect(await jetstream.findPosts(tracked.did)).toEqual([
          expect.objectContaining({
            uri: `at://${tracked.did}/app.bsky.feed.post/next`,
          }),
        ]),
      );
    },
  );

  test("jetstream-9: メンバーがフォローしたアカウントの、以後の投稿を保存する", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const followee = await seed.account("followee");
    const [socket] = await jetstream.connect();
    await member.follow(followee);

    // act
    await jetstream.syncAccountKindUseCase.execute({ did: followee.did });
    send(socket, postEvent(followee.did));

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findPosts(followee.did)).toHaveLength(1),
    );
  });

  test("jetstream-10: メンバーの誰もフォローしなくなったアカウントの、以後のレコードは、メンバー宛てのものだけ保存する", async ({
    db,
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    const follow = await member.follow(tracked);
    const [socket] = await jetstream.connect();
    await db.delete(schema.follows).where(eq(schema.follows.uri, follow.uri));
    const other = await seed.account("other");
    await other.follow(tracked);

    // act
    await jetstream.syncAccountKindUseCase.execute({ did: tracked.did });
    send(socket, postEvent(tracked.did), followEvent(tracked.did, member.did));

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findFollows(tracked.did)).toHaveLength(1),
    );
    expect(await jetstream.findPosts(tracked.did)).toEqual([]);
  });

  test("jetstream-11: Jetstreamがさかのぼれる期間より長く止まっていたときは、欠けた期間をログとメトリクスに出す", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    await jetstream.cursorStore.setCursor(
      jetstream.url,
      new Date("2026-01-01T00:00:00.000Z").getTime() * 1000,
    );
    const logger = jetstream.loggerManager.createLogger("test");
    const warn = vi.spyOn(logger, "warn");
    vi.spyOn(jetstream.loggerManager, "createLogger").mockReturnValue(logger);
    const [socket] = await jetstream.connect();

    // act
    send(
      socket,
      {
        $type: "message",
        payload: { $type: `${NSID}#info`, name: "OutdatedCursor" },
      },
      postEvent(tracked.did, { time: "2026-01-03T00:00:00.000Z" }),
    );

    // assert
    await vi.waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        { from: "2026-01-01T00:00:00.000Z", to: "2026-01-03T00:00:00.000Z" },
        expect.any(String),
      ),
    );
    expect(await jetstream.metricReporter.getMetrics()).toContain(
      "worker_jetstream_gap_total 1",
    );
  });

  test("jetstream-12: 保存・削除したレコードの件数を、コレクションと操作ごとにメトリクスに出す", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const stranger = await seed.account("stranger");
    const [socket] = await jetstream.connect();
    const repost = {
      collection: "app.bsky.feed.repost",
      record: {
        $type: "app.bsky.feed.repost",
        subject: { uri: "at://did:plc:other/app.bsky.feed.post/1", cid },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const metric = (operation: string) =>
      `worker_records_indexed_total{source="jetstream",collection="app.bsky.feed.repost",operation="${operation}"} 1`;

    // act
    send(
      socket,
      postEvent(tracked.did, repost),
      postEvent(stranger.did, { ...repost, operation: "delete" }),
      postEvent(tracked.did, { ...repost, operation: "delete" }),
    );

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.metricReporter.getMetrics()).toContain(
        metric("delete"),
      ),
    );
    expect(await jetstream.metricReporter.getMetrics()).toContain(
      metric("create"),
    );
  });

  test("jetstream-13: メンバーと追跡アカウントの数を、メトリクスに出す", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    await member.follow(await seed.member("other"));
    await tracked.follow(await seed.account("untracked"));

    // act
    await jetstream.connect();

    // assert
    const metrics = await jetstream.metricReporter.getMetrics();
    expect(metrics).toContain('worker_account_roster_size{kind="member"} 2');
    expect(metrics).toContain('worker_account_roster_size{kind="tracked"} 1');
  });

  test("jetstream-14: まだ保存・削除していないコレクションと操作の件数も、起動時から0件としてメトリクスに出す", async ({
    jetstream,
  }) => {
    // act
    await jetstream.connect();

    // assert
    const metrics = await jetstream.metricReporter.getMetrics();
    expect(metrics).toContain(
      'worker_records_indexed_total{source="jetstream",collection="app.bsky.graph.listitem",operation="update"} 0',
    );
  });

  test("jetstream-16: 最後に受け取ったイベントの番号を、メトリクスに出す", async ({
    jetstream,
  }) => {
    // arrange
    const [socket] = await jetstream.connect();

    // act
    send(
      socket,
      postEvent("did:plc:stranger", { seq: 29901490671 }),
      postEvent("did:plc:stranger", { seq: 29901490672 }),
    );

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.metricReporter.getMetrics()).toContain(
        "worker_jetstream_last_event_seq 29901490672",
      ),
    );
  });

  test("jetstream-17: Jetstreamにつないだ回数を、メトリクスに出す", async ({
    jetstream,
  }) => {
    // arrange
    const increment = vi.fn();
    const [socket] = await jetstream.connect({
      metricReporter: {
        increment,
        initialize: vi.fn(),
        set: vi.fn(),
        getMetrics: vi.fn(),
      },
    });

    // act
    socket.close(1001);

    // assert
    await vi.waitFor(
      () =>
        expect(increment.mock.calls).toEqual([
          ["worker_jetstream_connections_total"],
          ["worker_jetstream_connections_total"],
        ]),
      { timeout: 5_000 },
    );
  });

  test("jetstream-18: 受信位置がずれているというJetstreamからの知らせの件数を、種類ごとにメトリクスに出す", async ({
    jetstream,
  }) => {
    // arrange
    const [socket] = await jetstream.connect();

    // act
    send(socket, {
      $type: "message",
      payload: { $type: `${NSID}#info`, name: "FutureCursor" },
    });

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.metricReporter.getMetrics()).toContain(
        'worker_jetstream_info_total{name="FutureCursor"} 1',
      ),
    );
  });

  test("jetstream-19: 読み取れずに捨てたイベントの件数を、メトリクスに出す", async ({
    jetstream,
  }) => {
    // arrange
    const [socket] = await jetstream.connect();

    // act
    socket.send("{");

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.metricReporter.getMetrics()).toContain(
        "worker_jetstream_frame_error_total 1",
      ),
    );
  });

  test("jetstream-20: 接続が切れてつなぎ直すときは、切れた理由をログに出す", async ({
    jetstream,
  }) => {
    // arrange
    const logger = jetstream.loggerManager.createLogger("test");
    const warn = vi.spyOn(logger, "warn");
    vi.spyOn(jetstream.loggerManager, "createLogger").mockReturnValue(logger);
    const [socket] = await jetstream.connect();

    // act
    socket.close(1001, "going away");

    // assert
    await vi.waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        {
          err: expect.objectContaining({ code: 1001, reason: "going away" }),
          attempt: 0,
        },
        expect.any(String),
      ),
    );
  });

  test("Jetstreamから受け取ったレコードでは、アカウントのrevを記録しない", async ({
    seed,
    jetstream,
  }) => {
    // arrange
    const member = await seed.member("member");
    const tracked = await seed.account("tracked");
    await member.follow(tracked);
    const [socket] = await jetstream.connect();

    // act
    send(socket, postEvent(tracked.did));

    // assert
    await vi.waitFor(async () =>
      expect(await jetstream.findPosts(tracked.did)).toHaveLength(1),
    );
    expect((await jetstream.findAccount(tracked.did))?.rev).toBeNull();
  });
});
