import { asAtUriString } from "@atproto/syntax";
import getRepostedBy from "@repo/client/app/bsky/feed/getRepostedBy";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getRepostedBy", () => {
  test("getRepostedBy-1: 指定した投稿をリポストしたアカウントをprofileViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await bob.post("指定した投稿");
    const otherPost = await bob.post("別の投稿");
    await alice.repost(post);
    await bob.repost(otherPost);

    // act
    const res = await client.call(getRepostedBy, {
      uri: asAtUriString(post.uri),
    });

    // assert
    expect(res).toMatchObject({
      uri: post.uri,
      repostedBy: [{ did: alice.did }],
    });
  });

  test("getRepostedBy-2: 新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const post = await alice.post("本文");
    await alice.repost(post);
    await bob.repost(post);
    await carol.repost(post);

    // act
    const firstPage = await client.call(getRepostedBy, {
      uri: asAtUriString(post.uri),
      limit: 2,
    });
    const secondPage = await client.call(getRepostedBy, {
      uri: asAtUriString(post.uri),
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.repostedBy.map((account) => account.did)).toEqual([
      carol.did,
      bob.did,
    ]);
    expect(secondPage.repostedBy.map((account) => account.did)).toEqual([
      alice.did,
    ]);
  });

  test("getRepostedBy-3: URIのDIDの代わりにハンドルでも投稿を指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("本文");
    await bob.repost(post);

    // act
    const res = await client.call(getRepostedBy, {
      uri: asAtUriString(post.uri.replace(alice.did, alice.handle)),
    });

    // assert
    expect(res).toMatchObject({
      uri: post.uri,
      repostedBy: [{ did: bob.did }],
    });
  });
});
