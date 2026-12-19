import { AtUri } from "@atproto/syntax";
import listNotifications from "@repo/client/app/bsky/notification/listNotifications";
import { schema } from "@repo/db";
import {
  accountFactory,
  postFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.notification.listNotifications", () => {
  const { ctx } = testSetup;

  test("listNotifications-1: 認証がないリクエストには401を返す", async () => {
    // arrange
    const { client } = await setupApiTest();

    // act
    const promise = client.call(listNotifications);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("listNotifications-2: 閲覧者宛ての通知を新しい順に返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const notify = async (sortAt: string) => {
      const record = await recordFactory(ctx.db, "app.bsky.graph.follow")
        .vars({ account: () => author })
        .create();
      await ctx.db.insert(schema.notifications).values({
        recordUri: record.uri,
        recipientDid: viewer.did,
        authorDid: author.did,
        reason: "follow",
        sortAt: new Date(sortAt),
      });
      return record;
    };
    const read = await notify("2024-01-01T00:00:00.000Z");
    const unread = await notify("2024-01-03T00:00:00.000Z");
    await ctx.db
      .update(schema.registrations)
      .set({ seenAt: new Date("2024-01-02T00:00:00.000Z") })
      .where(eq(schema.registrations.accountDid, viewer.did));
    loginAs(viewer.did);

    // act
    const res = await client.call(listNotifications);

    // assert
    expect(res.notifications).toMatchObject([
      { uri: unread.uri, author: { did: author.did } },
      { uri: read.uri, author: { did: author.did } },
    ]);
  });

  test("listNotifications-3: 既読時刻以前の通知を既読、それより後を未読にする", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const notify = async (sortAt: string) => {
      const record = await recordFactory(ctx.db, "app.bsky.graph.follow")
        .vars({ account: () => author })
        .create();
      await ctx.db.insert(schema.notifications).values({
        recordUri: record.uri,
        recipientDid: viewer.did,
        authorDid: author.did,
        reason: "follow",
        sortAt: new Date(sortAt),
      });
      return record;
    };
    const read = await notify("2024-01-01T00:00:00.000Z");
    const unread = await notify("2024-01-03T00:00:00.000Z");
    await ctx.db
      .update(schema.registrations)
      .set({ seenAt: new Date("2024-01-02T00:00:00.000Z") })
      .where(eq(schema.registrations.accountDid, viewer.did));
    loginAs(viewer.did);

    // act
    const res = await client.call(listNotifications);

    // assert
    expect(res.notifications).toMatchObject([
      { uri: unread.uri, isRead: false },
      { uri: read.uri, isRead: true },
    ]);
  });

  test("listNotifications-4: reasonsを指定すると、その種類の通知だけを返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const notify = async (reason: "follow" | "like") => {
      const record = await recordFactory(ctx.db, "app.bsky.graph.follow")
        .vars({ account: () => author })
        .create();
      await ctx.db.insert(schema.notifications).values({
        recordUri: record.uri,
        recipientDid: viewer.did,
        authorDid: author.did,
        reason,
        sortAt: new Date(),
      });
      return record;
    };
    const follow = await notify("follow");
    await notify("like");
    loginAs(viewer.did);

    // act
    const res = await client.call(listNotifications, { reasons: ["follow"] });

    // assert
    expect(res.notifications).toMatchObject([
      { uri: follow.uri, reason: "follow" },
    ]);
  });

  test("listNotifications-5: seenAtに閲覧者の既読時刻を返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    await ctx.db
      .update(schema.registrations)
      .set({ seenAt: new Date("2024-01-02T00:00:00.000Z") })
      .where(eq(schema.registrations.accountDid, viewer.did));
    loginAs(viewer.did);

    // act
    const res = await client.call(listNotifications);

    // assert
    expect(res.seenAt).toBe("2024-01-02T00:00:00.000Z");
  });

  test("listNotifications-6: 閲覧者がスレッドで隠したリプライの通知は返さない", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const createPost = (account: { did: string }) =>
      postFactory(ctx.db).vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ accountDid: () => account.did })
            .create(),
      });
    const root = await createPost(viewer).create();
    const notifyReply = async () => {
      const reply = await createPost(author)
        .use((t) => t.asReplyTo(root))
        .create();
      await ctx.db.insert(schema.notifications).values({
        recordUri: reply.uri,
        recipientDid: viewer.did,
        authorDid: author.did,
        reason: "reply",
        reasonSubject: root.uri,
        sortAt: new Date(),
      });
      return reply;
    };
    const visible = await notifyReply();
    const hidden = await notifyReply();
    const rootUri = new AtUri(root.uri);
    await recordFactory(ctx.db, "app.bsky.feed.threadgate")
      .vars({ account: () => viewer })
      .props({
        uri: () =>
          AtUri.make(
            viewer.did,
            "app.bsky.feed.threadgate",
            rootUri.rkey,
          ).toString(),
        json: () => ({
          $type: "app.bsky.feed.threadgate",
          post: root.uri,
          createdAt: new Date().toISOString(),
          hiddenReplies: [hidden.uri],
        }),
      })
      .create();
    loginAs(viewer.did);

    // act
    const res = await client.call(listNotifications);

    // assert
    expect(res.notifications.map(({ uri }) => uri)).toEqual([visible.uri]);
  });

  test("listNotifications-7: seenAtを指定すると400を返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    loginAs(viewer.did);

    // act
    const promise = client.call(listNotifications, {
      seenAt: "2024-01-02T00:00:00.000Z",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });
});
