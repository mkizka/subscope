import getTimeline from "@repo/client/app/bsky/feed/getTimeline";
import {
  accountFactory,
  followFactory,
  postFactory,
  postFeedItemFactory,
  recordFactory,
  repostFactory,
  repostFeedItemFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getTimeline", () => {
  const { ctx } = testSetup;

  type Account = Awaited<
    ReturnType<ReturnType<typeof accountFactory>["create"]>
  >;

  const createAccount = () =>
    accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();

  const follow = (account: Account, followee: Account) =>
    followFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.graph.follow")
            .vars({ account: () => account })
            .create(),
        followee: () => followee,
      })
      .create();

  type ReplyTo = { uri: string; cid: string };

  const createPost = async (
    account: Account,
    {
      createdAt = new Date(),
      replyTo,
    }: { createdAt?: Date; replyTo?: [parent: ReplyTo, root?: ReplyTo] } = {},
  ) => {
    const post = await postFactory(ctx.db)
      .use((t) => (replyTo ? t.asReplyTo(...replyTo) : {}))
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => account })
            .create(),
      })
      .props({ createdAt: () => createdAt })
      .create();
    await postFeedItemFactory(ctx.db)
      .vars({ post: () => post })
      .create();
    return post;
  };

  const createRepost = async (account: Account) => {
    const subject = await createPost(await createAccount());
    const repost = await repostFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.repost")
            .vars({ account: () => account })
            .create(),
        subject: () => subject,
      })
      .create();
    await repostFeedItemFactory(ctx.db)
      .vars({ repost: () => repost })
      .create();
    return repost;
  };

  test("getTimeline-1: 認証がないリクエストには401を返す", async () => {
    // arrange
    const { client } = await setupApiTest();

    // act
    const promise = client.call(getTimeline);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("getTimeline-2: 閲覧者本人とフォロー先の投稿・リポストを含める", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const followee = await createAccount();
    await follow(viewer, followee);
    const ownPost = await createPost(viewer);
    const followeePost = await createPost(followee);
    const followeeRepost = await createRepost(followee);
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
          post: expect.objectContaining({ uri: followeeRepost.subjectUri }),
          reason: expect.objectContaining({
            by: expect.objectContaining({ did: followee.did }),
          }),
        }),
      ]),
    );
  });

  test("getTimeline-3: フォロー先以外の投稿・リポストは含めない", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const stranger = await createAccount();
    await createPost(stranger);
    await createRepost(stranger);
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toEqual([]);
  });

  test("getTimeline-4: 新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const oldPost = await createPost(viewer, {
      createdAt: new Date("2024-01-01"),
    });
    const middlePost = await createPost(viewer, {
      createdAt: new Date("2024-01-02"),
    });
    const newPost = await createPost(viewer, {
      createdAt: new Date("2024-01-03"),
    });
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

  test("getTimeline-5: 投稿者にプロフィールレコードがなくても投稿を含め、authorはDIDとハンドルだけにする", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const followee = await accountFactory(ctx.db).create();
    await follow(viewer, followee);
    const post = await createPost(followee);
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

  test("getTimeline-6: 同じ投稿・リポストは1回だけ含める", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const followee = await createAccount();
    await follow(viewer, followee);
    await follow(viewer, followee);
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    const posts = [
      await createPost(followee, { createdAt }),
      await createPost(followee, { createdAt }),
    ];
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed.map((item) => item.post.uri).sort()).toEqual(
      posts.map(({ uri }) => uri).sort(),
    );
  });

  test("feedViewPost-1: リプライには、スレッドの起点と親の投稿をreplyに含める", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const root = await createPost(viewer, {
      createdAt: new Date("2024-01-01"),
    });
    const parent = await createPost(viewer, {
      createdAt: new Date("2024-01-02"),
      replyTo: [root],
    });
    await createPost(viewer, {
      createdAt: new Date("2024-01-03"),
      replyTo: [parent, root],
    });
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

  test("threadgate-10: 返信制限に違反した返信のfeedViewPostには、replyを含めない", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const root = await createPost(viewer, {
      createdAt: new Date("2024-01-01"),
    });
    const reply = await postFactory(ctx.db)
      .use((t) => t.asReplyTo(root))
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => viewer })
            .create(),
      })
      .props({ violatesThreadgate: () => true })
      .create();
    await postFeedItemFactory(ctx.db)
      .vars({ post: () => reply })
      .create();
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline, { limit: 1 });

    // assert
    expect(res.feed).toMatchObject([{ post: { uri: reply.uri } }]);
    expect(res.feed[0]?.reply).toBeUndefined();
  });

  test("feedViewPost-2: 起点や親が見つからないときは、その投稿をnotFoundPostにする", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const missing = {
      uri: `at://${viewer.did}/app.bsky.feed.post/missing`,
      cid: "bafyreimissing",
    };
    await createPost(viewer, { replyTo: [missing] });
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

  test("feedViewPost-3: リポストには、リポストしたアカウントと日時をreasonに含める", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await createAccount();
    const repost = await createRepost(viewer);
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toMatchObject([
      {
        post: { uri: repost.subjectUri },
        reason: {
          $type: "app.bsky.feed.defs#reasonRepost",
          by: { did: viewer.did },
          indexedAt: repost.indexedAt.toISOString(),
        },
      },
    ]);
  });
});
