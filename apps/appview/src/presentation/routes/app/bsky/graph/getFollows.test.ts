import { asAtIdentifierString } from "@atproto/syntax";
import getFollows from "@repo/client/app/bsky/graph/getFollows";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.graph.getFollows", () => {
  test("getFollows-1: 指定したアカウントをsubjectに、フォロー先をfollowsにprofileViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const followee = await seed.account("followee");
    await account.follow(followee);
    await followee.follow(account);

    // act
    const res = await client.call(getFollows, {
      actor: asAtIdentifierString(account.did),
    });

    // assert
    expect(res).toMatchObject({
      subject: { did: account.did },
      follows: [{ did: followee.did }],
    });
  });

  test("getFollows-2: 新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const oldAccount = await seed.account("old");
    const middleAccount = await seed.account("middle");
    const newAccount = await seed.account("new");
    await account.follow(oldAccount);
    await account.follow(middleAccount);
    await account.follow(newAccount);

    // act
    const firstPage = await client.call(getFollows, {
      actor: asAtIdentifierString(account.did),
      limit: 2,
    });
    const secondPage = await client.call(getFollows, {
      actor: asAtIdentifierString(account.did),
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.follows.map((a) => a.did)).toEqual([
      newAccount.did,
      middleAccount.did,
    ]);
    expect(secondPage.follows.map((a) => a.did)).toEqual([oldAccount.did]);
  });

  test("getFollows-3: 保存されていないアカウントには400を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getFollows, {
      actor: "did:plc:notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });
});
