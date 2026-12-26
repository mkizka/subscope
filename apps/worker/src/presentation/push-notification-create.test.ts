import type { Did } from "@atproto/did";
import type { RecordEvent } from "@atproto/tap";
import { test as base } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const likeEvent = ({
  did,
  post,
  action = "create",
}: {
  did: Did;
  post: { uri: string; cid: string };
  action?: "create" | "update";
}): RecordEvent => ({
  id: 1,
  type: "record",
  action,
  did,
  rev: "3aaaaaaaaaaaa",
  collection: "app.bsky.feed.like",
  rkey: "like",
  cid: fakeCid(),
  record: {
    $type: "app.bsky.feed.like",
    createdAt: new Date().toISOString(),
    subject: { uri: post.uri, cid: post.cid },
  },
  live: true,
});

describe("プッシュ通知の送信(通知作成時)", () => {
  const test = base.extend("setup", async ({ db, seed }) => {
    const jobTest = await setupJobTest(db);
    const member = await seed.member("member");
    const liker = await seed.account("liker");
    const post = await member.post("メンバーの投稿");
    return { ...jobTest, member, liker, post };
  });

  test("push-5: 通知を新しく作ると、受け取るメンバーが登録したすべての端末に送る", async ({
    db,
    setup,
  }) => {
    // arrange
    const {
      indexCommit,
      runSendPushNotificationJobs,
      webPushSender,
      member,
      liker,
      post,
    } = setup;
    const keys = { p256dh: "p256dh", auth: "auth" };
    await db.insert(schema.pushSubscriptions).values([
      { endpoint: "https://push.test/1", accountDid: member.did, ...keys },
      { endpoint: "https://push.test/2", accountDid: member.did, ...keys },
      { endpoint: "https://push.test/3", accountDid: liker.did, ...keys },
    ]);

    // act
    await indexCommit(likeEvent({ did: liker.did, post }));
    await runSendPushNotificationJobs();

    // assert
    expect(webPushSender.getSent().map((s) => s.endpoint)).toEqual([
      "https://push.test/1",
      "https://push.test/2",
    ]);
  });

  test("push-6: すでに保存していた通知は、レコードの更新や再受信で作り直しても送らない", async ({
    setup,
  }) => {
    // arrange
    const { indexCommit, jobScheduler, member, liker, post } = setup;

    // act
    await indexCommit(likeEvent({ did: liker.did, post }));
    await indexCommit(likeEvent({ did: liker.did, post, action: "update" }));

    // assert
    expect(jobScheduler.getSendPushNotificationJobs()).toMatchObject([
      { recipientDid: member.did },
    ]);
  });
});
