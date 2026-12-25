import { asAtIdentifierString } from "@atproto/syntax";
import getServerMemberFollowers from "@repo/client/me/subsco/graph/getServerMemberFollowers";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.graph.getServerMemberFollowers", () => {
  test("getServerMemberFollowers-1: 指定したアカウントをフォローしているメンバーだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const memberFollower = await seed.member("memberFollower");
    const nonMemberFollower = await seed.account("nonMemberFollower");
    await memberFollower.follow(account);
    await nonMemberFollower.follow(account);

    // act
    const res = await client.call(getServerMemberFollowers, {
      actor: asAtIdentifierString(account.did),
    });

    // assert
    expect(res.followers.map((a) => a.did)).toEqual([memberFollower.did]);
  });

  test("getServerMemberFollowers-2: 新しくフォローした順に並べ、ページ送りする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const oldFollower = await seed.member("oldFollower");
    const middleFollower = await seed.member("middleFollower");
    const newFollower = await seed.member("newFollower");
    await oldFollower.follow(account);
    await middleFollower.follow(account);
    await newFollower.follow(account);

    // act
    const firstPage = await client.call(getServerMemberFollowers, {
      actor: asAtIdentifierString(account.did),
      limit: 2,
    });
    const secondPage = await client.call(getServerMemberFollowers, {
      actor: asAtIdentifierString(account.did),
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.followers.map((a) => a.did)).toEqual([
      newFollower.did,
      middleFollower.did,
    ]);
    expect(secondPage.followers.map((a) => a.did)).toEqual([oldFollower.did]);
  });

  test("getServerMemberFollowers-3: totalにはページに関係なくメンバーのフォロワーの総数を入れる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const account = await seed.account("account");
    const member1 = await seed.member("member1");
    await member1.follow(account);
    const member2 = await seed.member("member2");
    await member2.follow(account);
    const nonMember = await seed.account("nonMember");
    await nonMember.follow(account);

    // act
    const res = await client.call(getServerMemberFollowers, {
      actor: asAtIdentifierString(account.did),
      limit: 1,
    });

    // assert
    expect(res.followers).toHaveLength(1);
    expect(res.total).toBe(2);
  });
});
