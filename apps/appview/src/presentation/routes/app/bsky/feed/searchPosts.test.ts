import { asDid } from "@atproto/did";
import searchPosts from "@repo/client/app/bsky/feed/searchPosts";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.searchPosts", () => {
  test("searchPosts-1: 本文がクエリに一致する投稿をpostViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const post = await author.post("探す投稿");
    await author.post("別の内容");

    // act
    const res = await client.call(searchPosts, { q: "探す" });

    // assert
    expect(res.posts).toMatchObject([
      { uri: post.uri, author: { did: author.did } },
    ]);
  });

  test("searchPosts-2: 返信も除かずに返す", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const root = await author.post("本文");
    const reply = await author.reply(root, "本文への返信");

    // act
    const res = await client.call(searchPosts, { q: "本文" });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([reply.uri, root.uri]);
  });

  test("searchPosts-3: qにfrom:{ハンドルかDID}が含まれる場合、それを語として扱わず、その投稿者の投稿だけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const other = await seed.account("other");
    const post = await author.post("本文");
    await other.post("本文");

    // act
    const byHandle = await client.call(searchPosts, {
      q: `本文 from:${author.handle}`,
    });
    const byDid = await client.call(searchPosts, {
      q: `本文 from:${author.did}`,
    });

    // assert
    expect(byHandle.posts.map((p) => p.uri)).toEqual([post.uri]);
    expect(byDid.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPosts-4: authorを指定した場合、その投稿者の投稿だけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const other = await seed.account("other");
    const post = await author.post("本文");
    await other.post("本文");

    // act
    const res = await client.call(searchPosts, {
      q: "本文",
      author: asDid(author.did),
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPosts-5: 投稿者のハンドルが解決できない場合、空の配列を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    await author.post("本文");

    // act
    const res = await client.call(searchPosts, {
      q: "本文 from:unknown.example.com",
    });

    // assert
    expect(res.posts).toEqual([]);
  });

  test("searchPosts-6: qにfrom:meが含まれる場合、閲覧者の投稿だけを返す。未ログインなら空の配列を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.account("viewer");
    const other = await seed.account("other");
    const post = await viewer.post("本文");
    await other.post("本文");

    // act
    const loggedOut = await client.call(searchPosts, { q: "本文 from:me" });
    loginAs(viewer.did);
    const loggedIn = await client.call(searchPosts, { q: "本文 from:me" });

    // assert
    expect(loggedOut.posts).toEqual([]);
    expect(loggedIn.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPosts-7: 投稿日時の新しい順に並べる", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const newPost = await author.post("本文", {
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    });
    const oldPost = await author.post("本文", {
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    // act
    const res = await client.call(searchPosts, { q: "本文" });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([newPost.uri, oldPost.uri]);
  });

  test("searchPosts-8: cursorを指定すると、それより古い投稿だけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const oldPost = await author.post("本文");
    const middlePost = await author.post("本文");
    const newPost = await author.post("本文");

    // act
    const firstPage = await client.call(searchPosts, { q: "本文", limit: 2 });
    const secondPage = await client.call(searchPosts, {
      q: "本文",
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.posts.map((p) => p.uri)).toEqual([
      newPost.uri,
      middlePost.uri,
    ]);
    expect(secondPage.posts.map((p) => p.uri)).toEqual([oldPost.uri]);
  });

  test("searchPosts-9: 大文字と小文字を区別しない", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const post = await author.post("Hello World");

    // act
    const res = await client.call(searchPosts, { q: "hELLO" });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPosts-10: クエリに含まれる記号は、その文字のまま本文と照らし合わせる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const percent = await author.post("100% success");
    const underscore = await author.post("foo_bar");
    const backslash = await author.post("foo\\bar");
    await author.post("1000 success");
    await author.post("foo-bar");

    // act
    const byPercent = await client.call(searchPosts, { q: "100%" });
    const byUnderscore = await client.call(searchPosts, { q: "foo_bar" });
    const byBackslash = await client.call(searchPosts, { q: "foo\\bar" });

    // assert
    expect(byPercent.posts.map((p) => p.uri)).toEqual([percent.uri]);
    expect(byUnderscore.posts.map((p) => p.uri)).toEqual([underscore.uri]);
    expect(byBackslash.posts.map((p) => p.uri)).toEqual([backslash.uri]);
  });
});
