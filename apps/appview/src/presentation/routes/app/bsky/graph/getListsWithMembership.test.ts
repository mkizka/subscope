import getListsWithMembership from "@repo/client/app/bsky/graph/getListsWithMembership";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.graph.getListsWithMembership", () => {
  test("getListsWithMembership-1: 認証がなければ401を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const subject = await seed.account("subject");

    // act
    const promise = client.call(getListsWithMembership, { actor: subject.did });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("getListsWithMembership-2: 閲覧者が作成したリストだけをlistViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const other = await seed.account("other");
    const subject = await seed.account("subject");
    const list = await viewer.list("リスト");
    await other.list("別のアカウントのリスト");
    loginAs(viewer.did);

    // act
    const res = await client.call(getListsWithMembership, {
      actor: subject.did,
    });

    // assert
    expect(res.listsWithMembership).toMatchObject([
      { list: { uri: list.uri, creator: { did: viewer.did } } },
    ]);
    expect(res.listsWithMembership[0]?.listItem).toBeUndefined();
  });

  test("getListsWithMembership-3: actorがリストに含まれていれば、listItemにそのリスト項目のuriとactorのprofileViewを入れる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const subject = await seed.account("subject");
    const list = await viewer.list("リスト");
    const listItem = await viewer.listItem(list, subject);
    loginAs(viewer.did);

    // act
    const res = await client.call(getListsWithMembership, {
      actor: subject.did,
    });

    // assert
    expect(res.listsWithMembership).toMatchObject([
      {
        list: { uri: list.uri },
        listItem: { uri: listItem.uri, subject: { did: subject.did } },
      },
    ]);
  });

  test("getListsWithMembership-4: purposesを指定すると、その用途のリストだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const subject = await seed.account("subject");
    await viewer.list("ユーザーリスト");
    const modlist = await viewer.list("モデレーションリスト", {
      purpose: "modlist",
    });
    loginAs(viewer.did);

    // act
    const res = await client.call(getListsWithMembership, {
      actor: subject.did,
      purposes: ["modlist"],
    });

    // assert
    expect(res.listsWithMembership).toMatchObject([
      { list: { uri: modlist.uri } },
    ]);
  });

  test("getListsWithMembership-5: 新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const oldList = await viewer.list("古いリスト");
    const middleList = await viewer.list("間のリスト");
    const newList = await viewer.list("新しいリスト");
    loginAs(viewer.did);
    const params = { actor: viewer.did, limit: 2 };

    // act
    const firstPage = await client.call(getListsWithMembership, params);
    const secondPage = await client.call(getListsWithMembership, {
      ...params,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.listsWithMembership.map(({ list }) => list.uri)).toEqual([
      newList.uri,
      middleList.uri,
    ]);
    expect(secondPage.listsWithMembership.map(({ list }) => list.uri)).toEqual([
      oldList.uri,
    ]);
  });
});
