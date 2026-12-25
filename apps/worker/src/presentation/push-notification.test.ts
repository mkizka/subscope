import type { Did } from "@atproto/did";
import { test as base } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

type Reason = (typeof schema.notifications.$inferInsert)["reason"];

describe("プッシュ通知の送信", () => {
  const test = base.extend("setup", async ({ db, seed }) => {
    const jobTest = await setupJobTest(db);
    const member = await seed.member("member");
    const author = await seed.account("author");
    const post = await member.post("メンバーの投稿");
    const subscribe = async (endpoint: string) => {
      await db.insert(schema.pushSubscriptions).values({
        endpoint,
        accountDid: member.did,
        p256dh: "p256dh",
        auth: "auth",
      });
    };
    await subscribe("https://push.test/1");
    const notify = async (
      reason: Reason,
      {
        record,
        subject,
      }: {
        record: { uri: string; accountDid: string; createdAt: Date };
        subject?: { uri: string };
      },
    ) => {
      await db.insert(schema.notifications).values({
        recordUri: record.uri,
        recipientDid: member.did,
        authorDid: record.accountDid,
        reason,
        reasonSubject: subject?.uri,
        sortAt: record.createdAt,
      });
    };
    const setHandle = async (did: Did, handle: string | null) => {
      await db
        .update(schema.accounts)
        .set({ handle })
        .where(eq(schema.accounts.did, did));
    };
    return { ...jobTest, member, author, post, subscribe, notify, setHandle };
  });

  test("push-1: 送る前に取り消された通知は送らない", async ({ db, setup }) => {
    // arrange
    const { sendPushNotification, webPushSender, member, author, post } = setup;
    const like = await author.like(post);
    await setup.notify("like", { record: like, subject: post });
    await db.delete(schema.notifications);

    // act
    await sendPushNotification(like.uri, member.did);

    // assert
    expect(webPushSender.getSent()).toEqual([]);
  });

  test.for([
    { reason: "like", title: "さんがいいねしました", body: "メンバーの投稿" },
    {
      reason: "repost",
      title: "さんがリポストしました",
      body: "メンバーの投稿",
    },
    { reason: "follow", title: "さんにフォローされました", body: "" },
    { reason: "reply", title: "さんが返信しました", body: "返信です" },
    { reason: "quote", title: "さんが引用しました", body: "引用です" },
    {
      reason: "mention",
      title: "さんがメンションしました",
      body: "メンションです",
    },
  ] as const)(
    "push-2: タイトルと本文を、通知の種類に合わせて設計書の表のとおりにする ($reason)",
    async ({ reason, title, body }, { setup }) => {
      // arrange
      const { sendPushNotification, webPushSender, member, author, post } =
        setup;
      await author.profile({ displayName: "テスト太郎" });
      const createRecord = {
        like: () => author.like(post),
        repost: () => author.repost(post),
        follow: () => author.follow(member),
        reply: () => author.reply(post, "返信です"),
        quote: () => author.post("引用です"),
        mention: () => author.post("メンションです"),
      };
      const record = await createRecord[reason]();
      await setup.notify(reason, {
        record,
        subject: reason === "follow" ? undefined : post,
      });

      // act
      await sendPushNotification(record.uri, member.did);

      // assert
      expect(webPushSender.getSent()).toMatchObject([
        { payload: { title: `テスト太郎${title}`, body } },
      ]);
    },
  );

  test("push-3: いいねとリポストは、同じ投稿への同じ種類の通知が端末上で1件にまとまるようにする", async ({
    seed,
    setup,
  }) => {
    // arrange
    const { sendPushNotification, webPushSender, member, author, post } = setup;
    const otherAuthor = await seed.account("other-author");
    const otherPost = await member.post("メンバーの別の投稿");
    const like = await author.like(post);
    const sameSubjectLike = await otherAuthor.like(post);
    const otherSubjectLike = await author.like(otherPost);
    await setup.notify("like", { record: like, subject: post });
    await setup.notify("like", { record: sameSubjectLike, subject: post });
    await setup.notify("like", {
      record: otherSubjectLike,
      subject: otherPost,
    });

    // act
    await sendPushNotification(like.uri, member.did);
    await sendPushNotification(sameSubjectLike.uri, member.did);
    await sendPushNotification(otherSubjectLike.uri, member.did);

    // assert
    const tags = webPushSender.getSent().map((s) => s.payload.tag);
    expect(tags).toHaveLength(3);
    expect(tags[0]).toBe(tags[1]);
    expect(tags[2]).not.toBe(tags[0]);
  });

  test("push-4: プッシュサーバーが404か410を返した端末の登録を削除する", async ({
    db,
    setup,
  }) => {
    // arrange
    const { sendPushNotification, webPushSender, member, author, post } = setup;
    await setup.subscribe("https://push.test/gone");
    webPushSender.markGone("https://push.test/gone");
    const like = await author.like(post);
    await setup.notify("like", { record: like, subject: post });

    // act
    await sendPushNotification(like.uri, member.did);

    // assert
    const rows = await db.select().from(schema.pushSubscriptions);
    expect(rows.map((r) => r.endpoint)).toEqual(["https://push.test/1"]);
  });

  test("push-7: 送った人のハンドルが分からないうちは、分かるまで待ってから送る", async ({
    setup,
  }) => {
    // arrange
    const {
      sendPushNotification,
      runSendPushNotificationJobs,
      webPushSender,
      member,
      author,
    } = setup;
    await setup.setHandle(author.did, null);
    const follow = await author.follow(member);
    await setup.notify("follow", { record: follow });

    // act
    await sendPushNotification(follow.uri, member.did);
    const sentBeforeResolved = [...webPushSender.getSent()];
    await setup.setHandle(author.did, "resolved.test");
    await runSendPushNotificationJobs();

    // assert
    expect(sentBeforeResolved).toEqual([]);
    expect(webPushSender.getSent()).toMatchObject([
      { payload: { title: "resolved.testさんにフォローされました" } },
    ]);
  });

  test("push-8: しばらく待ってもハンドルが分からなければ、名前をDIDにして送る", async ({
    setup,
  }) => {
    // arrange
    const {
      sendPushNotification,
      runSendPushNotificationJobs,
      jobScheduler,
      webPushSender,
      member,
      author,
    } = setup;
    await setup.setHandle(author.did, null);
    const follow = await author.follow(member);
    await setup.notify("follow", { record: follow });

    // act
    await sendPushNotification(follow.uri, member.did);
    while (jobScheduler.getSendPushNotificationJobs().length > 0) {
      await runSendPushNotificationJobs();
    }

    // assert
    expect(webPushSender.getSent()).toMatchObject([
      { payload: { title: `${author.did}さんにフォローされました` } },
    ]);
  });
});
