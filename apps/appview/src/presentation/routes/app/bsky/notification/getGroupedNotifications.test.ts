import getGroupedNotifications from "@repo/client/app/bsky/notification/getGroupedNotifications";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

const nsid = "app.bsky.notification.getGroupedNotifications";

describe("app.bsky.notification.getGroupedNotifications", () => {
  test("getGroupedNotifications-1: 認証がないリクエストには401を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getGroupedNotifications);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("getGroupedNotifications-2: 同じ投稿へのいいねとリポストは、種類ごとに1つのグループにまとめる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const post = await alice.post("投稿");
    await seed.notification(alice, {
      reason: "like",
      record: await bob.like(post),
      subject: post,
    });
    await seed.notification(alice, {
      reason: "repost",
      record: await bob.repost(post),
      subject: post,
    });
    await seed.notification(alice, {
      reason: "like",
      record: await carol.like(post),
      subject: post,
    });
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res.groups).toMatchObject([
      {
        count: 2,
        kind: {
          $type: `${nsid}#likeGroup`,
          post: post.uri,
          items: [{ actor: carol.did }, { actor: bob.did }],
        },
      },
      {
        count: 1,
        kind: {
          $type: `${nsid}#repostGroup`,
          post: post.uri,
          items: [{ actor: bob.did }],
        },
      },
    ]);
  });

  test("getGroupedNotifications-3: フィードジェネレーターへのいいねは、フィードジェネレーターごとにまとめる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const generator = await alice.generator("フィード");
    for (const actor of [bob, carol]) {
      await seed.notification(alice, {
        reason: "like",
        record: await actor.like(generator),
        subject: generator,
      });
    }
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res.groups).toMatchObject([
      {
        count: 2,
        kind: { $type: `${nsid}#generatorLikeGroup`, generator: generator.uri },
      },
    ]);
  });

  test("getGroupedNotifications-4: フォローは1つのグループにまとめる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    for (const actor of [bob, carol]) {
      await seed.notification(alice, {
        reason: "follow",
        record: await actor.follow(alice),
      });
    }
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res.groups).toMatchObject([
      { count: 2, kind: { $type: `${nsid}#followGroup` } },
    ]);
  });

  test("getGroupedNotifications-5: 返信・引用・メンションはまとめずに1件ずつ返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    const mention = await bob.post("@alice.test メンション");
    const quote = await bob.quote(post, "引用");
    const reply1 = await bob.reply(post, "返信1");
    const reply2 = await bob.reply(post, "返信2");
    await seed.notification(alice, { reason: "mention", record: mention });
    await seed.notification(alice, {
      reason: "quote",
      record: quote,
      subject: post,
    });
    for (const record of [reply1, reply2]) {
      await seed.notification(alice, {
        reason: "reply",
        record,
        subject: post,
      });
    }
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res.groups.map((group) => group.kind)).toEqual([
      {
        $type: `${nsid}#replyNotification`,
        post: reply2.uri,
        parent: post.uri,
      },
      {
        $type: `${nsid}#replyNotification`,
        post: reply1.uri,
        parent: post.uri,
      },
      { $type: `${nsid}#quoteNotification`, post: quote.uri },
      { $type: `${nsid}#mentionNotification`, post: mention.uri },
    ]);
  });

  test("getGroupedNotifications-6: relatedViewsに、グループが参照するアカウント・投稿・フィードジェネレーターを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    const generator = await alice.generator("フィード");
    for (const subject of [post, generator]) {
      await seed.notification(alice, {
        reason: "like",
        record: await bob.like(subject),
        subject,
      });
    }
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res.relatedViews).toHaveLength(3);
    expect(res.relatedViews).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          $type: "app.bsky.actor.defs#profileViewBasic",
          did: bob.did,
        }),
        expect.objectContaining({
          $type: "app.bsky.feed.defs#postView",
          uri: post.uri,
        }),
        expect.objectContaining({
          $type: "app.bsky.feed.defs#generatorView",
          uri: generator.uri,
        }),
      ]),
    );
  });

  test("getGroupedNotifications-7: グループの最新の通知が既読時刻以前なら、グループを既読にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const oldFollow = await bob.follow(alice);
    const newFollow = await carol.follow(alice);
    const mention = await bob.post("@alice.test メンション");
    await seed.notification(alice, { reason: "follow", record: oldFollow });
    await seed.notification(alice, { reason: "follow", record: newFollow });
    await seed.notification(alice, { reason: "mention", record: mention });
    await db
      .update(schema.registrations)
      .set({ seenAt: newFollow.createdAt })
      .where(eq(schema.registrations.accountDid, alice.did));
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res).toMatchObject({
      seenAt: newFollow.createdAt.toISOString(),
      groups: [
        { kind: { $type: `${nsid}#mentionNotification` }, isRead: false },
        { kind: { $type: `${nsid}#followGroup` }, isRead: true },
      ],
    });
  });

  test("getGroupedNotifications-8: feedがconversationsなら返信・引用・メンションだけを、followersならフォローだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    await seed.notification(alice, {
      reason: "follow",
      record: await bob.follow(alice),
    });
    await seed.notification(alice, {
      reason: "mention",
      record: await bob.post("@alice.test メンション"),
    });
    await seed.notification(alice, {
      reason: "quote",
      record: await bob.quote(post, "引用"),
      subject: post,
    });
    await seed.notification(alice, {
      reason: "reply",
      record: await bob.reply(post, "返信"),
      subject: post,
    });
    loginAs(alice.did);

    // act
    const conversations = await client.call(getGroupedNotifications, {
      feed: "conversations",
    });
    const followers = await client.call(getGroupedNotifications, {
      feed: "followers",
    });

    // assert
    expect(conversations.groups).toMatchObject([
      { kind: { $type: `${nsid}#replyNotification` } },
      { kind: { $type: `${nsid}#quoteNotification` } },
      { kind: { $type: `${nsid}#mentionNotification` } },
    ]);
    expect(followers.groups).toMatchObject([
      { kind: { $type: `${nsid}#followGroup` } },
    ]);
  });

  test("getGroupedNotifications-9: feedがpeople-i-followかactivityなら、501とMethodNotImplementedを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    loginAs(alice.did);

    // act & assert
    const error = { status: 501, error: "MethodNotImplemented" };
    await expect(
      client.call(getGroupedNotifications, { feed: "people-i-follow" }),
    ).rejects.toMatchObject(error);
    await expect(
      client.call(getGroupedNotifications, { feed: "activity" }),
    ).rejects.toMatchObject(error);
  });

  test("getGroupedNotifications-10: 閲覧者がスレッドで隠したリプライの通知は返さない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    const visible = await bob.reply(post, "表示するリプライ");
    const hidden = await bob.reply(post, "隠したリプライ");
    for (const record of [visible, hidden]) {
      await seed.notification(alice, {
        reason: "reply",
        record,
        subject: post,
      });
    }
    await alice.threadgate(post, { hiddenReplies: [hidden] });
    loginAs(alice.did);

    // act
    const res = await client.call(getGroupedNotifications);

    // assert
    expect(res.groups.map((group) => group.kind)).toMatchObject([
      { post: visible.uri },
    ]);
  });
});
