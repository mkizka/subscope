import listNotifications from "@repo/client/app/bsky/notification/listNotifications";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.notification.listNotifications", () => {
  test("listNotifications-1: 認証がないリクエストには401を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(listNotifications);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("listNotifications-2: 閲覧者宛ての通知を新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.member("bob");
    const carol = await seed.account("carol");
    const dave = await seed.account("dave");
    const oldFollow = await bob.follow(alice);
    const middleFollow = await carol.follow(alice);
    const newFollow = await dave.follow(alice);
    for (const record of [oldFollow, middleFollow, newFollow]) {
      await seed.notification(alice, { reason: "follow", record });
    }
    await seed.notification(bob, {
      reason: "follow",
      record: await carol.follow(bob),
    });
    loginAs(alice.did);

    // act
    const page1 = await client.call(listNotifications, { limit: 2 });
    const page2 = await client.call(listNotifications, {
      limit: 2,
      cursor: page1.cursor,
    });

    // assert
    expect(page1.notifications).toMatchObject([
      { uri: newFollow.uri, cid: newFollow.cid, author: { did: dave.did } },
      {
        uri: middleFollow.uri,
        cid: middleFollow.cid,
        author: { did: carol.did },
      },
    ]);
    expect(page2.notifications).toMatchObject([
      { uri: oldFollow.uri, cid: oldFollow.cid, author: { did: bob.did } },
    ]);
  });

  test("listNotifications-3: 既読時刻以前の通知を既読、それより後を未読にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const read = await bob.follow(alice);
    const unread = await carol.follow(alice);
    await seed.notification(alice, { reason: "follow", record: read });
    await seed.notification(alice, { reason: "follow", record: unread });
    await db
      .update(schema.registrations)
      .set({ seenAt: read.createdAt })
      .where(eq(schema.registrations.accountDid, alice.did));
    loginAs(alice.did);

    // act
    const res = await client.call(listNotifications);

    // assert
    expect(res.notifications).toMatchObject([
      { uri: unread.uri, isRead: false },
      { uri: read.uri, isRead: true },
    ]);
  });

  test("listNotifications-4: reasonsを指定すると、その種類の通知だけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    const follow = await bob.follow(alice);
    const like = await bob.like(post);
    await seed.notification(alice, { reason: "follow", record: follow });
    await seed.notification(alice, {
      reason: "like",
      record: like,
      subject: post,
    });
    loginAs(alice.did);

    // act
    const res = await client.call(listNotifications, { reasons: ["follow"] });

    // assert
    expect(res.notifications).toMatchObject([
      { uri: follow.uri, reason: "follow" },
    ]);
  });

  test("listNotifications-5: seenAtに閲覧者の既読時刻を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    await db
      .update(schema.registrations)
      .set({ seenAt: new Date("2024-01-02T00:00:00.000Z") })
      .where(eq(schema.registrations.accountDid, alice.did));
    loginAs(alice.did);

    // act
    const res = await client.call(listNotifications);

    // assert
    expect(res.seenAt).toBe("2024-01-02T00:00:00.000Z");
  });

  test("listNotifications-6: 閲覧者がスレッドで隠したリプライの通知は返さない", async ({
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
    const res = await client.call(listNotifications);

    // assert
    expect(res.notifications.map(({ uri }) => uri)).toEqual([visible.uri]);
  });

  test("listNotifications-7: seenAtを指定すると400を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    loginAs(alice.did);

    // act
    const promise = client.call(listNotifications, {
      seenAt: "2024-01-02T00:00:00.000Z",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });
});
