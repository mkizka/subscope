import { asAtUriString } from "@atproto/syntax";
import getList from "@repo/client/app/bsky/graph/getList";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.graph.getList", () => {
  test("getList-1: リストのlistViewと、追加されたアカウントのprofileViewをitemsで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.member("creator");
    const subject = await seed.account("subject");
    const list = await creator.list("リスト");
    const listItem = await creator.listItem(list, subject);
    const otherList = await creator.list("別のリスト");
    await creator.listItem(otherList, creator);

    // act
    const res = await client.call(getList, { list: asAtUriString(list.uri) });

    // assert
    expect(res.list).toMatchObject({
      uri: list.uri,
      name: list.name,
      creator: { did: creator.did },
    });
    expect(res.items).toMatchObject([
      { uri: listItem.uri, subject: { did: subject.did } },
    ]);
  });

  test("getList-2: 保存されていないリストには400を返す", async ({ db }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getList, {
      list: "at://did:plc:notfound/app.bsky.graph.list/notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });

  test("getList-3: ハンドルを解決できないURIは、保存されていないリストとして扱う", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getList, {
      list: "at://notfound.example/app.bsky.graph.list/notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });

  test("getList-4: 新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.member("creator");
    const list = await creator.list("リスト");
    const oldItem = await creator.listItem(list, await seed.account("old"));
    const middleItem = await creator.listItem(
      list,
      await seed.account("middle"),
    );
    const newItem = await creator.listItem(list, await seed.account("new"));
    const params = { list: asAtUriString(list.uri), limit: 2 };

    // act
    const firstPage = await client.call(getList, params);
    const secondPage = await client.call(getList, {
      ...params,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.items.map((item) => item.uri)).toEqual([
      newItem.uri,
      middleItem.uri,
    ]);
    expect(secondPage.items.map((item) => item.uri)).toEqual([oldItem.uri]);
  });
});
