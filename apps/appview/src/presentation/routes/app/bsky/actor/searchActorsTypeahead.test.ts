import searchActorsTypeahead from "@repo/client/app/bsky/actor/searchActorsTypeahead";
import { accountFactory, testSetup } from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.actor.searchActorsTypeahead", () => {
  const { ctx } = testSetup;

  test("searchActorsTypeahead-1: 表示名が大文字・小文字を区別せず一致するアカウントをprofileViewBasicで返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const account = await accountFactory(ctx.db)
      .use((t) => t.withProfile({ displayName: "Zqx Alice" }))
      .create();
    await accountFactory(ctx.db)
      .props({ handle: () => "bob.test" })
      .use((t) => t.withProfile({ displayName: "Bob" }))
      .create();

    // act
    const res = await client.call(searchActorsTypeahead, {
      q: "zqx",
    });

    // assert
    expect(res.actors).toMatchObject([
      { did: account.did, displayName: "Zqx Alice" },
    ]);
  });

  test("searchActorsTypeahead-2: ハンドルが一致するアカウントは、プロフィールレコードがなくても返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const account = await accountFactory(ctx.db)
      .props({ handle: () => "zqx-carol.test" })
      .create();

    // act
    const res = await client.call(searchActorsTypeahead, { q: "zqx" });

    // assert
    expect(res.actors).toMatchObject([{ did: account.did }]);
  });

  test("searchActorsTypeahead-3: 空白だけの検索語には何も返さない", async () => {
    // arrange
    const { client } = await setupApiTest();
    await accountFactory(ctx.db)
      .use((t) => t.withProfile({ displayName: "Zqx Alice" }))
      .create();

    // act
    const res = await client.call(searchActorsTypeahead, { q: " " });

    // assert
    expect(res.actors).toEqual([]);
  });

  test("searchActorsTypeahead-4: 2文字以下の検索語は、表示名かハンドルの先頭が一致するアカウントだけを返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const byDisplayName = await accountFactory(ctx.db)
      .use((t) => t.withProfile({ displayName: "Zqy" }))
      .create();
    const byHandle = await accountFactory(ctx.db)
      .props({ handle: () => "zqx-dave.test" })
      .create();
    await accountFactory(ctx.db)
      .use((t) => t.withProfile({ displayName: "Azq" }))
      .create();
    await accountFactory(ctx.db)
      .props({ handle: () => "a-zq.test" })
      .create();

    // act
    const res = await client.call(searchActorsTypeahead, { q: "zq" });

    // assert
    expect(res.actors.map((actor) => actor.did).sort()).toEqual(
      [byDisplayName.did, byHandle.did].sort(),
    );
  });
});
