import getAuthorFeed from "@repo/client/app/bsky/feed/getAuthorFeed";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getAuthorFeed", () => {
  test("getAuthorFeed-1: 指定したアカウントの投稿をfeedViewPostで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("本文");
    await bob.post("ほかのアカウントの投稿");

    // act
    const res = await client.call(getAuthorFeed, { actor: alice.handle });

    // assert
    expect(res.feed).toMatchObject([
      { post: { uri: post.uri, author: { did: alice.did } } },
    ]);
  });

  test("getAuthorFeed-2: 解決できないハンドルには400を返す", async ({ db }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getAuthorFeed, { actor: "notfound.test" });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });

  test("getAuthorFeed-3: filterがposts_with_mediaのとき、画像を添付したアカウント自身の投稿だけを返し、リポストは含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const imagePost = await alice.post("画像", { image: { alt: "猫" } });
    await alice.post("文字だけ");
    await alice.repost(await bob.post("画像", { image: { alt: "犬" } }));

    // act
    const res = await client.call(getAuthorFeed, {
      actor: alice.handle,
      filter: "posts_with_media",
    });

    // assert
    expect(res.feed).toMatchObject([{ post: { uri: imagePost.uri } }]);
  });

  test("getAuthorFeed-4: filterがposts_no_repliesのとき、リプライを含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    await alice.reply(post, "リプライ");
    const bobPost = await bob.post("リポストされる投稿");
    await alice.repost(bobPost);

    // act
    const res = await client.call(getAuthorFeed, {
      actor: alice.handle,
      filter: "posts_no_replies",
    });

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([
      bobPost.uri,
      post.uri,
    ]);
  });

  test("getAuthorFeed-5: filterがposts_and_author_threadsのとき、リプライは親とルートがともにアカウント自身の投稿であるものだけを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("起点");
    const selfReply = await alice.reply(post, "自分へのリプライ");
    const bobReply = await bob.reply(post, "bobのリプライ");
    await alice.reply(bobReply, "親がbobのリプライ");
    const bobPost = await bob.post("bobの起点");
    await alice.reply(bobPost, "起点と親がbobのリプライ");

    // act
    const res = await client.call(getAuthorFeed, {
      actor: alice.handle,
      filter: "posts_and_author_threads",
    });

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([
      selfReply.uri,
      post.uri,
    ]);
  });

  test("getAuthorFeed-6: filterがposts_with_videoのとき、動画を添付したアカウント自身の投稿だけを返し、リポストは含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const videoPost = await alice.post("動画", { video: { alt: "猫" } });
    await alice.post("画像", { image: { alt: "猫" } });
    await alice.repost(await bob.post("動画", { video: { alt: "犬" } }));

    // act
    const res = await client.call(getAuthorFeed, {
      actor: alice.handle,
      filter: "posts_with_video",
    });

    // assert
    expect(res.feed).toMatchObject([{ post: { uri: videoPost.uri } }]);
  });

  test("getAuthorFeed-7: includePinsがtrueで1ページ目のとき、プロフィールのピン留め投稿を先頭にreasonPin付きで返し、元の位置からは除く", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const pinned = await alice.post("ピン留めする投稿");
    const newer = await alice.post("新しい投稿");
    await alice.profile({ pinnedPost: pinned });

    // act
    const res = await client.call(getAuthorFeed, {
      actor: alice.handle,
      includePins: true,
    });
    const withoutPins = await client.call(getAuthorFeed, {
      actor: alice.handle,
    });

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([
      pinned.uri,
      newer.uri,
    ]);
    expect(res.feed[0]?.reason?.$type).toBe("app.bsky.feed.defs#reasonPin");
    expect(res.feed[1]?.reason).toBeUndefined();
    expect(withoutPins.feed.map((item) => item.post.uri)).toEqual([
      newer.uri,
      pinned.uri,
    ]);
    expect(withoutPins.feed.every((item) => !item.reason)).toBe(true);
  });

  test("getAuthorFeed-8: cursorがあるページと、アカウント以外の投稿がピン留めされている場合は、ピン留め投稿を先頭に入れない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const alicePost = await alice.post("aliceの投稿");
    const bobPost = await bob.post("bobの投稿");
    await alice.profile({ pinnedPost: alicePost });
    await bob.profile({ pinnedPost: alicePost });

    // act
    const paged = await client.call(getAuthorFeed, {
      actor: alice.handle,
      includePins: true,
      cursor: new Date().toISOString(),
    });
    const notOwn = await client.call(getAuthorFeed, {
      actor: bob.handle,
      includePins: true,
    });

    // assert
    expect(paged.feed.map((item) => item.post.uri)).toEqual([alicePost.uri]);
    expect(paged.feed[0]?.reason).toBeUndefined();
    expect(notOwn.feed.map((item) => item.post.uri)).toEqual([bobPost.uri]);
  });

  test("getAuthorFeed-9: filterがposts_and_replies_onlyのとき、投稿とすべてのリプライを返し、リポストは含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    const bobPost = await bob.post("bobの投稿");
    const reply = await alice.reply(bobPost, "リプライ");
    await alice.repost(bobPost);

    // act
    const res = await client.call(getAuthorFeed, {
      actor: alice.handle,
      filter: "posts_and_replies_only",
    });

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([
      reply.uri,
      post.uri,
    ]);
  });

  test("getAuthorFeed-10: 投稿とリポストを新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const bobPost = await bob.post("リポストされる投稿");
    const oldPost = await alice.post("古い投稿");
    await alice.repost(bobPost);
    const newPost = await alice.post("新しい投稿");

    // act
    const firstPage = await client.call(getAuthorFeed, {
      actor: alice.handle,
      limit: 2,
    });
    const secondPage = await client.call(getAuthorFeed, {
      actor: alice.handle,
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.feed.map((item) => item.post.uri)).toEqual([
      newPost.uri,
      bobPost.uri,
    ]);
    expect(secondPage.feed.map((item) => item.post.uri)).toEqual([oldPost.uri]);
  });
});
