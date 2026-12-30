import { AtUri } from "@atproto/syntax";
import { JobQueue, JobScheduler } from "@repo/common/infrastructure";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { Queue, Worker } from "bullmq";
import { eq } from "drizzle-orm";
import type { StartedTestContainer } from "testcontainers";
import { GenericContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, vi } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

describe("統計の集計", () => {
  let container: StartedTestContainer;
  let redisUrl: string;
  let jobQueue: JobQueue;
  let jobScheduler: JobScheduler;
  let queue: Queue;

  beforeAll(async () => {
    container = await new GenericContainer("redis:8.12-alpine")
      .withExposedPorts(6379)
      .start();
    redisUrl = `redis://${container.getHost()}:${container.getMappedPort(6379)}`;
    jobQueue = new JobQueue({ REDIS_URL: redisUrl });
    jobScheduler = new JobScheduler(jobQueue);
    queue = new Queue("aggregatePostStats", { connection: { url: redisUrl } });
  });

  afterAll(async () => {
    await queue.close();
    await jobQueue.close();
    await container.stop();
  });

  const runDelayedJob = async () => {
    await vi.waitFor(async () => expect(await queue.getDelayedCount()).toBe(1));
    await queue.promoteJobs();
  };

  test("aggregate-1: 同じ対象のジョブが実行待ちの間に来たイベントは、そのジョブにまとめる", async () => {
    // arrange
    const uri = AtUri.make("did:plc:aggregate1", "app.bsky.feed.post", "a");

    // act
    await jobScheduler.scheduleAggregatePostStats(uri);
    await jobScheduler.scheduleAggregatePostStats(uri);

    // assert
    expect(await queue.getDelayedCount()).toBe(1);
    await queue.obliterate({ force: true });
  });

  test("aggregate-2: ジョブの実行中や完了後に来たイベントは、もう一度集計する", async () => {
    // arrange
    const uri = AtUri.make("did:plc:aggregate2", "app.bsky.feed.post", "a");
    const { promise: firstJobBlocker, resolve: finishFirstJob } =
      Promise.withResolvers<undefined>();
    let runCount = 0;
    const worker = new Worker(
      "aggregatePostStats",
      async () => {
        runCount++;
        if (runCount === 1) await firstJobBlocker;
      },
      { connection: { url: redisUrl } },
    );

    // act
    await jobScheduler.scheduleAggregatePostStats(uri);
    await runDelayedJob();
    await vi.waitFor(() => expect(runCount).toBe(1));
    await jobScheduler.scheduleAggregatePostStats(uri);
    finishFirstJob(undefined);
    await runDelayedJob();
    await vi.waitFor(() => expect(runCount).toBe(2));
    await jobScheduler.scheduleAggregatePostStats(uri);
    await runDelayedJob();

    // assert
    await vi.waitFor(() => expect(runCount).toBe(3));
    await worker.close();
  });

  test("aggregate-3: 投稿のジョブが実行待ちの間に来た別の投稿のイベントも、そのジョブにまとめる", async () => {
    // arrange
    const uriA = AtUri.make("did:plc:aggregate3", "app.bsky.feed.post", "a");
    const uriB = AtUri.make("did:plc:aggregate3", "app.bsky.feed.post", "b");

    // act
    await jobScheduler.scheduleAggregatePostStats(uriA);
    await jobScheduler.scheduleAggregatePostStats(uriB);

    // assert
    expect(await queue.getDelayedCount()).toBe(1);
    expect(await jobQueue.popBatchItems("aggregatePostStats", 1000)).toEqual(
      expect.arrayContaining([uriA.toString(), uriB.toString()]),
    );
    await queue.obliterate({ force: true });
  });
});

describe("集計する返信", () => {
  test("aggregate-5: 返信制限に違反した返信は、返信数に数えない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { aggregatePostStats } = await setupJobTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("投稿");
    await alice.reply(post, "返信");
    const violatingReply = await alice.reply(post, "制限に違反した返信");
    await db
      .update(schema.posts)
      .set({ violatesThreadgate: true })
      .where(eq(schema.posts.uri, violatingReply.uri));

    // act
    await aggregatePostStats([post.uri]);

    // assert
    expect(await db.select().from(schema.postStats)).toMatchObject([
      { postUri: post.uri, replyCount: 1 },
    ]);
  });
});
