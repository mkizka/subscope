import getFollowedAccounts from "@repo/client/me/subsco/server/getFollowedAccounts";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getFollowedAccounts", () => {
  test("getFollowedAccounts-1: メンバーの1人以上にフォローされているアカウントだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const member = await seed.member("member");
    const followedMember = await seed.member("followedMember");
    const followee = await seed.account("followee");
    const other = await seed.account("other");
    const otherFollowee = await seed.account("otherFollowee");
    await member.follow(followee);
    await member.follow(followedMember);
    await other.follow(otherFollowee);
    loginAs(member.did);

    // act
    const res = await client.call(getFollowedAccounts);

    // assert
    expect(res.followedAccounts.map((a) => a.profile.did).sort()).toEqual(
      [followee.did, followedMember.did].sort(),
    );
  });

  test("getFollowedAccounts-2: フォローしているメンバーが多い順に並べる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const serverMember1 = await seed.member("serverMember1");
    const serverMember2 = await seed.member("serverMember2");
    const followedByOne = await seed.account("followedByOne");
    const followedByTwo = await seed.account("followedByTwo");
    await serverMember1.follow(followedByOne);
    await serverMember1.follow(followedByTwo);
    await serverMember2.follow(followedByTwo);
    loginAs(serverMember1.did);

    // act
    const page1 = await client.call(getFollowedAccounts, { limit: 1 });
    const page2 = await client.call(getFollowedAccounts, {
      limit: 1,
      cursor: page1.cursor,
    });

    // assert
    expect([
      ...page1.followedAccounts,
      ...page2.followedAccounts,
    ]).toMatchObject([
      { profile: { did: followedByTwo.did }, memberFollowersCount: 2 },
      { profile: { did: followedByOne.did }, memberFollowersCount: 1 },
    ]);
  });

  test("getFollowedAccounts-3: totalにはページに関係なくフォローされているアカウントの総数を入れる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");
    await serverMember.follow(await seed.account("followee1"));
    await serverMember.follow(await seed.account("followee2"));
    loginAs(serverMember.did);

    // act
    const res = await client.call(getFollowedAccounts, { limit: 1 });

    // assert
    expect(res.followedAccounts).toHaveLength(1);
    expect(res.total).toBe(2);
  });

  test("getFollowedAccounts-4: qを指定すると、表示名かハンドルにqを含むアカウントだけを返す。totalはqに関係なく総数のままにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");
    const match = await seed.account("match");
    await match.profile({ displayName: "Needle Name" });
    await serverMember.follow(match);
    await serverMember.follow(await seed.account("other"));
    loginAs(serverMember.did);

    // act
    const res = await client.call(getFollowedAccounts, { q: "needle" });

    // assert
    expect(res.followedAccounts.map((a) => a.profile.did)).toEqual([match.did]);
    expect(res.total).toBe(2);
  });
});
