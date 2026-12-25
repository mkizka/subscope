import { asAtIdentifierString } from "@atproto/syntax";
import getKnownFollowers from "@repo/client/app/bsky/graph/getKnownFollowers";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.graph.getKnownFollowers", () => {
  test("getKnownFollowers-1: 認証がなければ401を返す", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const subject = await seed.account("subject");

    // act
    const promise = client.call(getKnownFollowers, {
      actor: asAtIdentifierString(subject.did),
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("getKnownFollowers-2: 指定したアカウントをsubjectに、閲覧者がフォローしているフォロワーだけをfollowersにprofileViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const subject = await seed.account("subject");
    const known = await seed.account("known");
    const unknown = await seed.account("unknown");
    const followedOnly = await seed.account("followedOnly");
    await viewer.follow(known);
    await viewer.follow(followedOnly);
    await known.follow(subject);
    await unknown.follow(subject);
    loginAs(viewer.did);

    // act
    const res = await client.call(getKnownFollowers, {
      actor: asAtIdentifierString(subject.did),
    });

    // assert
    expect(res).toMatchObject({
      subject: { did: subject.did },
      followers: [{ did: known.did }],
    });
  });

  test("getKnownFollowers-3: 閲覧者がフォローした新しい順に並べ、cursorより古いものを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const subject = await seed.account("subject");
    const oldAccount = await seed.account("old");
    const middleAccount = await seed.account("middle");
    const newAccount = await seed.account("new");
    await newAccount.follow(subject);
    await middleAccount.follow(subject);
    await oldAccount.follow(subject);
    await viewer.follow(oldAccount);
    await viewer.follow(middleAccount);
    await viewer.follow(newAccount);
    loginAs(viewer.did);

    // act
    const firstPage = await client.call(getKnownFollowers, {
      actor: asAtIdentifierString(subject.did),
      limit: 2,
    });
    const secondPage = await client.call(getKnownFollowers, {
      actor: asAtIdentifierString(subject.did),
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

  test("getKnownFollowers-4: 保存されていないアカウントには400を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    loginAs(viewer.did);

    // act
    const promise = client.call(getKnownFollowers, {
      actor: "did:plc:notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });
});
