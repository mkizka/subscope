import { asAtUriString } from "@atproto/syntax";
import getLikes from "@repo/client/app/bsky/feed/getLikes";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getLikes", () => {
  test("getLikes-1: 指定した投稿にいいねしたアカウントをprofileViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await bob.post("指定した投稿");
    const otherPost = await bob.post("別の投稿");
    await alice.like(post);
    await bob.like(otherPost);

    // act
    const res = await client.call(getLikes, {
      uri: asAtUriString(post.uri),
    });

    // assert
    expect(res).toMatchObject({
      uri: post.uri,
      likes: [{ actor: { did: alice.did } }],
    });
  });

  test("getLikes-2: 新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const post = await alice.post("本文");
    await alice.like(post);
    await bob.like(post);
    await carol.like(post);

    // act
    const firstPage = await client.call(getLikes, {
      uri: asAtUriString(post.uri),
      limit: 2,
    });
    const secondPage = await client.call(getLikes, {
      uri: asAtUriString(post.uri),
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.likes.map((like) => like.actor.did)).toEqual([
      carol.did,
      bob.did,
    ]);
    expect(secondPage.likes.map((like) => like.actor.did)).toEqual([alice.did]);
  });

  test("getLikes-3: URIのDIDの代わりにハンドルでも投稿を指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("本文");
    await bob.like(post);

    // act
    const res = await client.call(getLikes, {
      uri: asAtUriString(post.uri.replace(alice.did, alice.handle)),
    });

    // assert
    expect(res).toMatchObject({
      uri: post.uri,
      likes: [{ actor: { did: bob.did } }],
    });
  });
});
