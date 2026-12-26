import getTimeline from "@repo/client/app/bsky/feed/getTimeline";
import { test } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getTimeline", () => {
  test("getTimeline-1: 認証がないリクエストには401を返す", async ({ db }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getTimeline);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("getTimeline-2: 閲覧者本人とフォロー先の投稿・リポストを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const followee = await seed.account("followee");
    const stranger = await seed.account("stranger");
    await viewer.follow(followee);
    const ownPost = await viewer.post("自分の投稿");
    const followeePost = await followee.post("フォロー先の投稿");
    const strangerPost = await stranger.post("フォロー先以外の投稿");
    await followee.repost(strangerPost);
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toHaveLength(3);
    expect(res.feed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          post: expect.objectContaining({ uri: ownPost.uri }),
        }),
        expect.objectContaining({
          post: expect.objectContaining({ uri: followeePost.uri }),
        }),
        expect.objectContaining({
          post: expect.objectContaining({ uri: strangerPost.uri }),
          reason: expect.objectContaining({
            by: expect.objectContaining({ did: followee.did }),
          }),
        }),
      ]),
    );
  });

  test("getTimeline-3: フォロー先以外の投稿・リポストは含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const stranger = await seed.account("stranger");
    const post = await stranger.post("フォロー先以外の投稿");
    await stranger.repost(post);
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toEqual([]);
  });

  test("getTimeline-4: 新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const oldPost = await viewer.post("古い投稿");
    const middlePost = await viewer.post("間の投稿");
    const newPost = await viewer.post("新しい投稿");
    loginAs(viewer.did);

    // act
    const firstPage = await client.call(getTimeline, { limit: 2 });
    const secondPage = await client.call(getTimeline, {
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.feed.map((item) => item.post.uri)).toEqual([
      newPost.uri,
      middlePost.uri,
    ]);
    expect(secondPage.feed.map((item) => item.post.uri)).toEqual([oldPost.uri]);
  });

  test("getTimeline-5: 投稿者にプロフィールレコードがなくても投稿を含め、authorはDIDとハンドルだけにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const followee = await seed.account("followee");
    await viewer.follow(followee);
    const post = await followee.post("本文");
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toMatchObject([
      {
        post: {
          uri: post.uri,
          author: { did: followee.did, handle: followee.handle },
        },
      },
    ]);
  });

  test("getTimeline-6: 同じ投稿・リポストは1回だけ含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const followee = await seed.account("followee");
    await viewer.follow(followee);
    await viewer.follow(followee);
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    const posts = [
      await followee.post("1つ目", { createdAt }),
      await followee.post("2つ目", { createdAt }),
    ];
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed.map((item) => item.post.uri).sort()).toEqual(
      posts.map(({ uri }) => uri).sort(),
    );
  });

  test("feedViewPost-1: リプライには、スレッドの起点と親の投稿をreplyに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const root = await viewer.post("起点");
    const parent = await viewer.reply(root, "親");
    await viewer.reply(parent, "リプライ");
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline, { limit: 1 });

    // assert
    expect(res.feed).toMatchObject([
      {
        reply: {
          root: { $type: "app.bsky.feed.defs#postView", uri: root.uri },
          parent: { $type: "app.bsky.feed.defs#postView", uri: parent.uri },
        },
      },
    ]);
  });

  test("threadgate-10: 返信制限に違反した返信のfeedViewPostには、replyを含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const root = await viewer.post("起点");
    const reply = await viewer.reply(root, "違反した返信");
    await db
      .update(schema.posts)
      .set({ violatesThreadgate: true })
      .where(eq(schema.posts.uri, reply.uri));
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline, { limit: 1 });

    // assert
    expect(res.feed).toMatchObject([{ post: { uri: reply.uri } }]);
    expect(res.feed[0]?.reply).toBeUndefined();
  });

  test("feedViewPost-2: 起点や親が見つからないときは、その投稿をnotFoundPostにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const missing = {
      uri: `at://${viewer.did}/app.bsky.feed.post/missing`,
      cid: fakeCid(),
    };
    await viewer.reply(missing, "リプライ");
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    const notFoundPost = {
      $type: "app.bsky.feed.defs#notFoundPost",
      uri: missing.uri,
      notFound: true,
    };
    expect(res.feed).toMatchObject([
      { reply: { root: notFoundPost, parent: notFoundPost } },
    ]);
  });

  test("feedViewPost-3: リポストには、リポストしたアカウントと日時をreasonに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const author = await seed.account("author");
    const post = await author.post("本文");
    const repost = await viewer.repost(post);
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toMatchObject([
      {
        post: { uri: post.uri },
        reason: {
          $type: "app.bsky.feed.defs#reasonRepost",
          by: { did: viewer.did },
          indexedAt: repost.indexedAt.toISOString(),
        },
      },
    ]);
  });
});
