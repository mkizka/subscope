import searchActors from "@repo/client/app/bsky/actor/searchActors";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.actor.searchActors", () => {
  test("searchActors-1: 表示名が大文字・小文字を区別せず一致するアカウントをprofileViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    await alice.profile({ displayName: "Zqx Alice" });
    const bob = await seed.account("bob");
    await bob.profile({ displayName: "Bob" });

    // act
    const res = await client.call(searchActors, { q: "zqx" });

    // assert
    expect(res.actors).toMatchObject([
      { did: alice.did, displayName: "Zqx Alice" },
    ]);
  });

  test("searchActors-2: ハンドルが一致するアカウントは、プロフィールレコードがなくても返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const carol = await seed.account("zqx-carol");

    // act
    const res = await client.call(searchActors, { q: "zqx" });

    // assert
    expect(res.actors).toMatchObject([{ did: carol.did }]);
  });

  test("searchActors-3: 空白だけの検索語には何も返さない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    await alice.profile({ displayName: "Zqx Alice" });

    // act
    const res = await client.call(searchActors, { q: " " });

    // assert
    expect(res.actors).toEqual([]);
  });

  test("searchActors-4: cursorを指定すると、前のページの続きを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const a = await seed.account("zqx-a");
    const b = await seed.account("zqx-b");
    const c = await seed.account("zqx-c");

    // act
    const firstPage = await client.call(searchActors, { q: "zqx", limit: 2 });
    const secondPage = await client.call(searchActors, {
      q: "zqx",
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.actors).toMatchObject([{ did: c.did }, { did: b.did }]);
    expect(secondPage.actors).toMatchObject([{ did: a.did }]);
    expect(secondPage.cursor).toBeUndefined();
  });

  test("searchActors-5: 新しく保存したアカウントから順に返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const oldest = await seed.account("zqx-oldest");
    const middle = await seed.account("middle");
    const newest = await seed.account("zqx-newest");
    await middle.profile({ displayName: "Zqx Middle" });

    // act
    const res = await client.call(searchActors, { q: "zqx" });

    // assert
    expect(res.actors).toMatchObject([
      { did: newest.did },
      { did: middle.did },
      { did: oldest.did },
    ]);
  });

  test.for([
    { q: "10%z", matched: "10%z", unmatched: "100z" },
    { q: "zq_x", matched: "zq_x", unmatched: "zqax" },
  ])(
    "searchActors-6: 検索語の%と_は、ワイルドカードではなくその文字として扱う($q)",
    async ({ q, matched, unmatched }, { db, seed }) => {
      // arrange
      const { client } = await setupApiTest(db);
      const alice = await seed.account("alice");
      await alice.profile({ displayName: matched });
      const bob = await seed.account("bob");
      await bob.profile({ displayName: unmatched });

      // act
      const res = await client.call(searchActors, { q });

      // assert
      expect(res.actors).toMatchObject([{ did: alice.did }]);
    },
  );
});
