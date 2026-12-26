import { asAtIdentifierString } from "@atproto/syntax";
import getActorLikes from "@repo/client/app/bsky/feed/getActorLikes";
import { test } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getActorLikes", () => {
  test("getActorLikes-1: 指定したアカウントがいいねした投稿をfeedViewPostで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const author = await seed.account("author");
    const post = await author.post("aliceがいいねした投稿");
    const otherPost = await author.post("投稿者がいいねした投稿");
    await alice.like(post);
    await author.like(otherPost);

    // act
    const res = await client.call(getActorLikes, {
      actor: asAtIdentifierString(alice.did),
    });

    // assert
    expect(res.feed).toMatchObject([
      { post: { uri: post.uri, author: { did: author.did } } },
    ]);
  });

  test("getActorLikes-2: 保存していない投稿へのいいねは数えずにlimit件まで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("保存している投稿");
    await alice.like(post);
    await alice.like({
      uri: "at://did:plc:unsaved/app.bsky.feed.post/unsaved",
      cid: fakeCid(),
    });

    // act
    const res = await client.call(getActorLikes, {
      actor: asAtIdentifierString(alice.did),
      limit: 1,
    });

    // assert
    expect(res.feed).toMatchObject([{ post: { uri: post.uri } }]);
  });

  test("getActorLikes-3: いいねの新しい順に並べ、cursorを指定するとそれより古いものだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const newPost = await alice.post("最後にいいねした投稿");
    const middlePost = await alice.post("間にいいねした投稿");
    const oldPost = await alice.post("最初にいいねした投稿");
    await alice.like(oldPost);
    await alice.like(middlePost);
    await alice.like(newPost);

    // act
    const firstPage = await client.call(getActorLikes, {
      actor: asAtIdentifierString(alice.did),
      limit: 2,
    });
    const secondPage = await client.call(getActorLikes, {
      actor: asAtIdentifierString(alice.did),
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
});
