import assert from "node:assert";
import { once } from "node:events";

import { asClassArgs } from "@gyaku/di";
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
import { z } from "zod";

import { InMemoryTapClient } from "../infrastructure/tap-client/tap-client.in-memory.js";
import { createWorkerRegistry } from "../shared/registry.js";
import { testEnv } from "../shared/test-utils.js";
import { MAX_IN_FLIGHT, TapSubscriber } from "./tap.js";

// prettier-ignore
const registry = createWorkerRegistry(testEnv)
  .replaceService("jobQueue", asClassArgs(InMemoryJobQueue))
  .replaceService("jobScheduler", asClassArgs(InMemoryJobScheduler))
  .replaceService("didCache", asClassArgs(InMemoryDidCache))
  .replaceService("didResolver", asClassArgs(InMemoryDidResolver))
  .replaceService("tapClient", asClassArgs(InMemoryTapClient))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  .replaceValue("syncWorker", {} as never);

const cid = "bafyreie5737gdxlw5i64vzichcalba3z2v5n6icifvx5xytvske7mr3hpm";

const recordEvent = ({
  id,
  ...record
}: {
  id: number;
  did: string;
  [key: string]: unknown;
}) => ({
  id,
  type: "record",
  record: {
    rev: "3l3qo2vutsw2b",
    collection: "app.bsky.feed.post",
    rkey: "3l3qo2vuowo2b",
    action: "create",
    record: {
      $type: "app.bsky.feed.post",
      text: "hello",
      createdAt: "2026-01-01T00:00:00.000Z",
    },
    cid,
    live: true,
    ...record,
  },
});

const tooLongPost = {
  $type: "app.bsky.feed.post",
  text: "too long uri",
  embed: {
    $type: "app.bsky.embed.record",
    record: {
      uri: `at://did:plc:other/app.bsky.feed.post/${"a".repeat(256)}`,
      cid,
    },
  },
  createdAt: "2026-01-01T00:00:00.000Z",
};

const test = base.extend("tap", async ({ db }, { onCleanup }) => {
  const services = await registry.replaceValue("db", db).resolve();
  const server = new WebSocketServer({ port: 0 });
  await once(server, "listening");
  const address = server.address();
  assert(typeof address === "object" && address);
  const connection = new Promise<WebSocket>((resolve) =>
    server.once("connection", resolve),
  );
  const subscriber = new TapSubscriber({
    loggerManager: services.loggerManager,
    metricReporter: services.metricReporter,
    indexCommitUseCase: services.indexCommitUseCase,
    upsertIdentityUseCase: services.upsertIdentityUseCase,
    env: { TAP_URL: `http://localhost:${address.port}` },
  });
  void subscriber.start();
  const socket = await connection;
  onCleanup(async () => {
    socket.close(1000);
    await new Promise((resolve) => server.close(resolve));
  });

  const acks: number[] = [];
  socket.on("message", (data) => {
    assert(Buffer.isBuffer(data));
    const { id } = z
      .object({ id: z.number() })
      .parse(JSON.parse(data.toString()));
    acks.push(id);
  });

  return {
    ...services,
    acks,
    send: (...events: object[]) => {
      for (const event of events) socket.send(JSON.stringify(event));
    },
    findPosts: (did: string) =>
      db.select().from(schema.posts).where(eq(schema.posts.accountDid, did)),
    findRev: async (did: string) => {
      const [found] = await db
        .select({ rev: schema.accounts.rev })
        .from(schema.accounts)
        .where(eq(schema.accounts.did, did));
      return found?.rev;
    },
  };
});

describe("Tapからのイベント受信", () => {
  test("channel-1: イベントは処理を終えてからTapにackする", async ({
    db,
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");

    // act
    tap.send(recordEvent({ id: 1, did: alice.did }), {
      id: 2,
      type: "identity",
      identity: {
        did: alice.did,
        handle: "alice.test",
        is_active: false,
        status: "takendown",
      },
    });

    // assert
    await vi.waitFor(() => expect(tap.acks.toSorted()).toEqual([1, 2]));
    expect(await tap.findPosts(alice.did)).toHaveLength(1);
    const [found] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.did, alice.did));
    expect(found?.status).toBe("takendown");
  });

  test("channel-2: サポートしないコレクションのrecordイベントは、保存せずにackする", async ({
    db,
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");

    // act
    tap.send(
      recordEvent({
        id: 1,
        did: alice.did,
        collection: "com.example.unknown",
      }),
    );

    // assert
    await vi.waitFor(() => expect(tap.acks).toEqual([1]));
    expect(await db.select().from(schema.records)).toEqual([]);
  });

  test("channel-3: DBの障害で保存できなかったイベントはackしない", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    vi.spyOn(tap.transactionManager, "transaction").mockRejectedValueOnce(
      new Error("db down"),
    );

    // act
    tap.send(
      recordEvent({ id: 1, did: alice.did }),
      recordEvent({ id: 2, did: alice.did }),
    );

    // assert
    await vi.waitFor(() => expect(tap.acks).toEqual([2]));
  });

  test("channel-4: スキーマに合わないレコードなど、処理しないと決めたイベントはackする", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");

    // act
    tap.send(
      recordEvent({
        id: 1,
        did: alice.did,
        record: { $type: "app.bsky.feed.post", text: "no createdAt" },
      }),
      recordEvent({
        id: 2,
        did: alice.did,
        rkey: "tooLong",
        record: tooLongPost,
      }),
    );

    // assert
    await vi.waitFor(() => expect(tap.acks.toSorted()).toEqual([1, 2]));
    expect(await tap.findPosts(alice.did)).toEqual([]);
  });

  test("channel-5: 処理中のイベントが上限に達したら、どれかを処理し終えるまで次のイベントを読まない", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const blocker = Promise.withResolvers<never>();
    const transaction = vi
      .spyOn(tap.transactionManager, "transaction")
      .mockImplementation(() => blocker.promise);

    // act
    tap.send(
      ...Array.from({ length: MAX_IN_FLIGHT + 1 }, (_, i) =>
        recordEvent({ id: i + 1, did: alice.did }),
      ),
    );
    await vi.waitFor(() =>
      expect(transaction).toHaveBeenCalledTimes(MAX_IN_FLIGHT),
    );
    await new Promise((resolve) => setTimeout(resolve, 200));

    // assert
    expect(transaction).toHaveBeenCalledTimes(MAX_IN_FLIGHT);
    blocker.reject(new Error("db down"));
    await vi.waitFor(() =>
      expect(transaction).toHaveBeenCalledTimes(MAX_IN_FLIGHT + 1),
    );
  });

  test("channel-6: 処理中のイベントを待たずに、次のイベントを処理する", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const blocker = Promise.withResolvers<never>();
    vi.spyOn(tap.transactionManager, "transaction").mockImplementationOnce(
      () => blocker.promise,
    );

    // act
    tap.send(
      recordEvent({ id: 1, did: alice.did }),
      recordEvent({ id: 2, did: alice.did, rkey: "3l3qo2vuowo2c" }),
    );

    // assert
    await vi.waitFor(() => expect(tap.acks).toEqual([2]));
    blocker.reject(new Error("db down"));
  });

  test("repoRev-1: recordイベントを処理したら、そのアカウントのrevをイベントのrevにする", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.account("alice");

    // act
    tap.send(recordEvent({ id: 1, did: alice.did, rev: "3aaaaaaaaaaaa" }));

    // assert
    await vi.waitFor(() => expect(tap.acks).toEqual([1]));
    expect(await tap.findRev(alice.did)).toBe("3aaaaaaaaaaaa");
  });

  test("repoRev-2: 保存しないレコードやサポートしないコレクションのイベントでも、revを記録する", async ({
    seed,
    tap,
  }) => {
    // arrange
    const unsupported = await seed.account("unsupported");
    const invalid = await seed.account("invalid");
    const tooLong = await seed.member("tooLong");

    // act
    tap.send(
      recordEvent({
        id: 1,
        did: unsupported.did,
        rev: "3aaaaaaaaaaaa",
        collection: "com.example.unknown",
      }),
      recordEvent({
        id: 2,
        did: invalid.did,
        rev: "3bbbbbbbbbbbb",
        record: { $type: "app.bsky.feed.post", text: "no createdAt" },
      }),
      recordEvent({
        id: 3,
        did: tooLong.did,
        rev: "3cccccccccccc",
        record: tooLongPost,
      }),
    );

    // assert
    await vi.waitFor(() => expect(tap.acks.toSorted()).toEqual([1, 2, 3]));
    expect(await tap.findRev(unsupported.did)).toBe("3aaaaaaaaaaaa");
    expect(await tap.findRev(invalid.did)).toBe("3bbbbbbbbbbbb");
    expect(await tap.findRev(tooLong.did)).toBe("3cccccccccccc");
  });

  test("repoRev-3: 記録済みより古いrevでは更新しない", async ({
    db,
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.account("alice");
    await db
      .update(schema.accounts)
      .set({ rev: "3bbbbbbbbbbbb" })
      .where(eq(schema.accounts.did, alice.did));

    // act
    tap.send(recordEvent({ id: 1, did: alice.did, rev: "3aaaaaaaaaaaa" }));

    // assert
    await vi.waitFor(() => expect(tap.acks).toEqual([1]));
    expect(await tap.findRev(alice.did)).toBe("3bbbbbbbbbbbb");
  });

  test("repoRev-4: DBの障害で保存できなかったイベントのrevは記録しない", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const transaction = vi
      .spyOn(tap.transactionManager, "transaction")
      .mockRejectedValueOnce(new Error("db down"));

    // act
    tap.send(recordEvent({ id: 1, did: alice.did, rev: "3aaaaaaaaaaaa" }));
    await vi.waitFor(() => expect(transaction).toHaveBeenCalledOnce());
    await new Promise((resolve) => setTimeout(resolve, 200));

    // assert
    expect(tap.acks).toEqual([]);
    expect(await tap.findRev(alice.did)).toBeNull();
  });

  test("repoRev-5: revを記録できなかったイベントのレコードは保存しない", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const save = vi
      .spyOn(tap.repoRevRepository, "save")
      .mockRejectedValueOnce(new Error("db down"));

    // act
    tap.send(recordEvent({ id: 1, did: alice.did }));
    await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
    await new Promise((resolve) => setTimeout(resolve, 200));

    // assert
    expect(tap.acks).toEqual([]);
    expect(await tap.findPosts(alice.did)).toEqual([]);
  });

  test("channel-7: 保存・削除したレコードの件数を、コレクションと操作ごとにメトリクスに出す", async ({
    seed,
    tap,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const like = {
      collection: "app.bsky.feed.like",
      record: {
        $type: "app.bsky.feed.like",
        subject: { uri: "at://did:plc:other/app.bsky.feed.post/1", cid },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    };

    // act
    tap.send(
      recordEvent({ id: 1, did: alice.did, ...like }),
      recordEvent({
        id: 2,
        did: alice.did,
        ...like,
        rkey: "unsaved",
        action: "delete",
      }),
    );

    // assert
    await vi.waitFor(() => expect(tap.acks.toSorted()).toEqual([1, 2]));
    const metrics = await tap.metricReporter.getMetrics();
    expect(metrics).toContain(
      'worker_records_indexed_total{source="tap",collection="app.bsky.feed.like",operation="create"} 1',
    );
    expect(metrics).toContain(
      'worker_records_indexed_total{source="tap",collection="app.bsky.feed.like",operation="delete"} 0',
    );
  });

  test("channel-8: まだ保存・削除していないコレクションと操作の件数も、起動時から0件としてメトリクスに出す", async ({
    tap,
  }) => {
    // act & assert
    const metrics = await tap.metricReporter.getMetrics();
    expect(metrics).toContain(
      'worker_records_indexed_total{source="tap",collection="app.bsky.graph.listitem",operation="update"} 0',
    );
  });
});
