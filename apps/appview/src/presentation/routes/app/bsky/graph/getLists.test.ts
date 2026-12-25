import getLists from "@repo/client/app/bsky/graph/getLists";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.graph.getLists", () => {
  test("getLists-1: 指定したアカウントが作成したリストをlistViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.member("creator");
    const other = await seed.account("other");
    const list = await creator.list("リスト");
    await other.list("別のアカウントのリスト");

    // act
    const res = await client.call(getLists, { actor: creator.did });

    // assert
    expect(res.lists).toMatchObject([
      { uri: list.uri, name: list.name, creator: { did: creator.did } },
    ]);
  });

  test("getLists-2: purposesを指定すると、その用途のリストだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.member("creator");
    const curatelist = await creator.list("ユーザーリスト");
    await creator.list("モデレーションリスト", { purpose: "modlist" });

    // act
    const res = await client.call(getLists, {
      actor: creator.did,
      purposes: ["curatelist"],
    });

    // assert
    expect(res.lists).toMatchObject([{ uri: curatelist.uri }]);
  });

  test("getLists-3: 新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.member("creator");
    const oldList = await creator.list("古いリスト");
    const middleList = await creator.list("間のリスト");
    const newList = await creator.list("新しいリスト");
    const params = { actor: creator.did, limit: 2 };

    // act
    const firstPage = await client.call(getLists, params);
    const secondPage = await client.call(getLists, {
      ...params,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.lists.map((list) => list.uri)).toEqual([
      newList.uri,
      middleList.uri,
    ]);
    expect(secondPage.lists.map((list) => list.uri)).toEqual([oldList.uri]);
  });
});
