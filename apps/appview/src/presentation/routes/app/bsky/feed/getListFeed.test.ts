import { asAtUriString } from "@atproto/syntax";
import getListFeed from "@repo/client/app/bsky/feed/getListFeed";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getListFeed", () => {
  test("getListFeed-1: リストのメンバーの投稿だけをfeedViewPostで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const owner = await seed.account("owner");
    const listed = await seed.account("listed");
    const stranger = await seed.account("stranger");
    const list = await owner.list("リスト");
    await owner.listItem(list, listed);
    const post = await listed.post("リストのメンバーの投稿");
    await stranger.post("リストのメンバー以外の投稿");

    // act
    const res = await client.call(getListFeed, {
      list: asAtUriString(list.uri),
    });

    // assert
    expect(res.feed).toMatchObject([
      { post: { uri: post.uri, author: { did: listed.did } } },
    ]);
  });

  test("getListFeed-2: URIのDIDの代わりにハンドルでもリストを指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const owner = await seed.account("owner");
    const listed = await seed.account("listed");
    const list = await owner.list("リスト");
    await owner.listItem(list, listed);
    const post = await listed.post("リストのメンバーの投稿");

    // act
    const res = await client.call(getListFeed, {
      list: asAtUriString(list.uri.replace(owner.did, owner.handle)),
    });

    // assert
    expect(res.feed).toMatchObject([{ post: { uri: post.uri } }]);
  });
});
