import { asDid } from "@atproto/did";
import searchPostsV2 from "@repo/client/app/bsky/feed/searchPostsV2";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.searchPostsV2", () => {
  test("searchPostsV2-1: queryを空白で区切った語をすべて本文に含む投稿をpostViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const post = await author.post("foo and bar");
    await author.post("foo only");

    // act
    const res = await client.call(searchPostsV2, { query: "  bar foo " });

    // assert
    expect(res.posts).toMatchObject([
      { uri: post.uri, author: { did: author.did } },
    ]);
  });

  test("searchPostsV2-2: queryを省略した場合、authorsで絞り込んだ投稿を返す", async ({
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
    const res = await client.call(searchPostsV2, {
      authors: [asDid(author.did)],
      sort: "recent",
      allTime: true,
      limit: 25,
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPostsV2-3: repliesOnlyがtrueなら返信だけ、excludeRepliesがtrueなら返信以外だけを返し、どちらもなければ両方を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const root = await author.post("本文");
    const reply = await author.reply(root, "返信");

    // act
    const replies = await client.call(searchPostsV2, {
      authors: [asDid(author.did)],
      repliesOnly: true,
    });
    const notReplies = await client.call(searchPostsV2, {
      authors: [asDid(author.did)],
      excludeReplies: true,
    });
    const both = await client.call(searchPostsV2, {
      authors: [asDid(author.did)],
    });

    // assert
    expect(replies.posts.map((p) => p.uri)).toEqual([reply.uri]);
    expect(notReplies.posts.map((p) => p.uri)).toEqual([root.uri]);
    expect(both.posts.map((p) => p.uri)).toEqual([reply.uri, root.uri]);
  });

  test("searchPostsV2-4: queryもauthorsも無い場合、空の配列を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    const root = await author.post("本文");
    await author.reply(root, "返信");

    // act
    const res = await client.call(searchPostsV2, { repliesOnly: true });

    // assert
    expect(res.posts).toEqual([]);
  });

  test("searchPostsV2-6: queryにfrom:meが含まれる場合、それを語として扱わず、閲覧者をauthorsに加える", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.account("viewer");
    const other = await seed.account("other");
    const post = await viewer.post("本文");
    await other.post("本文");
    loginAs(viewer.did);

    // act
    const res = await client.call(searchPostsV2, { query: "from:me 本文" });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("searchPostsV2-7: 未ログインでfrom:meを含むqueryの場合、空の配列を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    await author.post("本文");

    // act
    const res = await client.call(searchPostsV2, { query: "from:me 本文" });

    // assert
    expect(res.posts).toEqual([]);
  });

  test("searchPostsV2-8: authorsのハンドルがどれも解決できない場合、空の配列を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const author = await seed.account("author");
    await author.post("本文");

    // act
    const res = await client.call(searchPostsV2, {
      query: "本文",
      authors: ["unknown.example.com"],
    });

    // assert
    expect(res.posts).toEqual([]);
  });
});
