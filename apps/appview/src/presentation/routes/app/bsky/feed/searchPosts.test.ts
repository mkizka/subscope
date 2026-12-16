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
});
