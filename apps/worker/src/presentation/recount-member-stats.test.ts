import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

describe("メンバーの統計の数え直し", () => {
  test("recount-1: メンバーの統計を、保存しているフォロー・投稿の数に合わせる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { recountMemberStats } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    await alice.follow(bob);
    await bob.follow(alice);
    await carol.follow(alice);
    await alice.post("1件目");
    await alice.post("2件目");
    await alice.post("3件目");
    await db.insert(schema.accountStats).values({
      accountDid: alice.did,
      followsCount: 10,
      followersCount: 10,
      postsCount: 10,
    });

    // act
    await recountMemberStats();

    // assert
    expect(await db.select().from(schema.accountStats)).toEqual([
      {
        accountDid: alice.did,
        followsCount: 1,
        followersCount: 2,
        postsCount: 3,
      },
    ]);
  });

  test("recount-2: メンバーでないアカウントの統計は数え直さない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { recountMemberStats } = await setupJobTest(db);
    const bob = await seed.account("bob");
    await db
      .insert(schema.accountStats)
      .values({ accountDid: bob.did, followsCount: 10 });

    // act
    await recountMemberStats();

    // assert
    expect(await db.select().from(schema.accountStats)).toMatchObject([
      { accountDid: bob.did, followsCount: 10 },
    ]);
  });
});
