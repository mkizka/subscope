import { asAtUriString } from "@atproto/syntax";
import getQuotes from "@repo/client/app/bsky/feed/getQuotes";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getQuotes", () => {
  test("getQuotes-1: 指定した投稿を引用した投稿をpostViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const target = await alice.post("引用される投稿");
    const quote = await bob.quote(target, "引用");
    await bob.post("引用ではない投稿");

    // act
    const res = await client.call(getQuotes, {
      uri: asAtUriString(target.uri),
    });

    // assert
    expect(res).toMatchObject({
      uri: target.uri,
      posts: [{ uri: quote.uri }],
    });
  });

  test("getQuotes-2: 新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const target = await alice.post("引用される投稿");
    const oldQuote = await alice.quote(target, "古い引用");
    const middleQuote = await alice.quote(target, "間の引用");
    const newQuote = await alice.quote(target, "新しい引用");

    // act
    const firstPage = await client.call(getQuotes, {
      uri: asAtUriString(target.uri),
      limit: 2,
    });
    const secondPage = await client.call(getQuotes, {
      uri: asAtUriString(target.uri),
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.posts.map((p) => p.uri)).toEqual([
      newQuote.uri,
      middleQuote.uri,
    ]);
    expect(secondPage.posts.map((p) => p.uri)).toEqual([oldQuote.uri]);
  });

  test("getQuotes-3: URIのDIDの代わりにハンドルでも投稿を指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("本文");
    const quote = await bob.quote(post, "引用");

    // act
    const res = await client.call(getQuotes, {
      uri: asAtUriString(post.uri.replace(alice.did, alice.handle)),
    });

    // assert
    expect(res).toMatchObject({
      uri: post.uri,
      posts: [{ uri: quote.uri }],
    });
  });
});
