import searchActorsTypeahead from "@repo/client/app/bsky/actor/searchActorsTypeahead";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.actor.searchActorsTypeahead", () => {
  test("searchActorsTypeahead-1: 表示名が大文字・小文字を区別せず一致するアカウントをprofileViewBasicで返す", async ({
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
    const res = await client.call(searchActorsTypeahead, { q: "zqx" });

    // assert
    expect(res.actors).toMatchObject([
      { did: alice.did, displayName: "Zqx Alice" },
    ]);
  });

  test("searchActorsTypeahead-2: ハンドルが一致するアカウントは、プロフィールレコードがなくても返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const carol = await seed.account("zqx-carol");

    // act
    const res = await client.call(searchActorsTypeahead, { q: "zqx" });

    // assert
    expect(res.actors).toMatchObject([{ did: carol.did }]);
  });

  test("searchActorsTypeahead-3: 空白だけの検索語には何も返さない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    await alice.profile({ displayName: "Zqx Alice" });

    // act
    const res = await client.call(searchActorsTypeahead, { q: " " });

    // assert
    expect(res.actors).toEqual([]);
  });

  test("searchActorsTypeahead-4: 2文字以下の検索語は、表示名かハンドルの先頭が一致するアカウントだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const byDisplayName = await seed.account("alice");
    await byDisplayName.profile({ displayName: "Zqy" });
    const byHandle = await seed.account("zqx-dave");
    const bob = await seed.account("bob");
    await bob.profile({ displayName: "Azq" });
    await seed.account("a-zq");

    // act
    const res = await client.call(searchActorsTypeahead, { q: "zq" });

    // assert
    expect(res.actors.map((actor) => actor.did).sort()).toEqual(
      [byDisplayName.did, byHandle.did].sort(),
    );
  });
});
