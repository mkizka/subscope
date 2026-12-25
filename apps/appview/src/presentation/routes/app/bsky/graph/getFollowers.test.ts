import { asAtIdentifierString } from "@atproto/syntax";
import getFollowers from "@repo/client/app/bsky/graph/getFollowers";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.graph.getFollowers", () => {
  test("getFollowers-1: 指定したアカウントをsubjectに、フォロワーをfollowersにprofileViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const follower = await seed.account("follower");
    await follower.follow(account);
    await account.follow(follower);

    // act
    const res = await client.call(getFollowers, {
      actor: asAtIdentifierString(account.did),
    });

    // assert
    expect(res).toMatchObject({
      subject: { did: account.did },
      followers: [{ did: follower.did }],
    });
  });

  test("getFollowers-2: 新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const oldAccount = await seed.account("old");
    const middleAccount = await seed.account("middle");
    const newAccount = await seed.account("new");
    await oldAccount.follow(account);
    await middleAccount.follow(account);
    await newAccount.follow(account);

    // act
    const firstPage = await client.call(getFollowers, {
      actor: asAtIdentifierString(account.did),
      limit: 2,
    });
    const secondPage = await client.call(getFollowers, {
      actor: asAtIdentifierString(account.did),
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.followers.map((a) => a.did)).toEqual([
      newAccount.did,
      middleAccount.did,
    ]);
    expect(secondPage.followers.map((a) => a.did)).toEqual([oldAccount.did]);
  });

  test("getFollowers-3: 保存されていないアカウントには400を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getFollowers, {
      actor: "did:plc:notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });
});
