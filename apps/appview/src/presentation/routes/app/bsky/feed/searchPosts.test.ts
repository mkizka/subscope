import { asDid } from "@atproto/did";
import searchPosts from "@repo/client/app/bsky/feed/searchPosts";
import {
  accountFactory,
  postFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.searchPosts", () => {
  const { ctx } = testSetup;

  const createPost = (
    account: Awaited<ReturnType<ReturnType<typeof accountFactory>["create"]>>,
    text: string,
  ) =>
    postFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => account })
            .create(),
      })
      .props({ text: () => text })
      .create();

  test("searchPosts-1: 本文がクエリに一致する投稿をpostViewで返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const post = await postFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => author })
            .create(),
      })
      .props({ text: () => "searchPostsで探す投稿" })
      .create();

    // act
    const res = await client.call(searchPosts, { q: "searchPosts" });

    // assert
    expect(res.posts).toMatchObject([
      { uri: post.uri, author: { did: author.did } },
    ]);
  });

  test("searchPosts-2: 返信も除かずに返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const author = await accountFactory(ctx.db).create();
    const create = (props: object) =>
      postFactory(ctx.db)
        .vars({
          record: () =>
            recordFactory(ctx.db, "app.bsky.feed.post")
              .vars({ account: () => author })
              .create(),
        })
        .props({ text: () => "searchPosts2の投稿", ...props })
        .create();
    const root = await create({});
    const reply = await create({
      replyParentUri: () => root.uri,
      replyParentCid: () => root.cid,
      replyRootUri: () => root.uri,
      replyRootCid: () => root.cid,
    });

    // act
    const res = await client.call(searchPosts, { q: "searchPosts2" });

    // assert
    expect(res.posts.map((p) => p.uri).sort()).toEqual(
      [root.uri, reply.uri].sort(),
    );
  });

  test("searchPosts-3: qにfrom:{ハンドルかDID}が含まれる場合、それを語として扱わず、その投稿者の投稿だけを返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const author = await accountFactory(ctx.db).create();
    const other = await accountFactory(ctx.db).create();
    const post = await createPost(author, "searchPosts3の投稿");
    await createPost(other, "searchPosts3の投稿");

    // act
    const byHandle = await client.call(searchPosts, {
      q: `searchPosts3 from:${author.handle}`,
    });
    const byDid = await client.call(searchPosts, {
      q: `searchPosts3 from:${author.did}`,
    });

    // assert
    expect(byHandle.posts.map((p) => p.uri)).toEqual([post.uri]);
    expect(byDid.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPosts-4: authorを指定した場合、その投稿者の投稿だけを返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const author = await accountFactory(ctx.db).create();
    const other = await accountFactory(ctx.db).create();
    const post = await createPost(author, "searchPosts4の投稿");
    await createPost(other, "searchPosts4の投稿");

    // act
    const res = await client.call(searchPosts, {
      q: "searchPosts4",
      author: asDid(author.did),
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPosts-5: 投稿者のハンドルが解決できない場合、空の配列を返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const author = await accountFactory(ctx.db).create();
    await createPost(author, "searchPosts5の投稿");

    // act
    const res = await client.call(searchPosts, {
      q: "searchPosts5 from:unknown.example.com",
    });

    // assert
    expect(res.posts).toEqual([]);
  });

  test("searchPosts-6: qにfrom:meが含まれる場合、閲覧者の投稿だけを返す。未ログインなら空の配列を返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const viewer = await accountFactory(ctx.db).create();
    const other = await accountFactory(ctx.db).create();
    const post = await createPost(viewer, "searchPosts6の投稿");
    await createPost(other, "searchPosts6の投稿");

    // act
    const loggedOut = await client.call(searchPosts, {
      q: "searchPosts6 from:me",
    });
    loginAs(viewer.did);
    const loggedIn = await client.call(searchPosts, {
      q: "searchPosts6 from:me",
    });

    // assert
    expect(loggedOut.posts).toEqual([]);
    expect(loggedIn.posts.map((p) => p.uri)).toEqual([post.uri]);
  });
});
