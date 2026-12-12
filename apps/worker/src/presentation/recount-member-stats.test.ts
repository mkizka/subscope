import { schema } from "@repo/db";
import {
  accountStatsFactory,
  followFactory,
  postFactory,
  registrationFactory,
  testSetup,
} from "@repo/test-utils";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

describe("メンバーの統計の数え直し", () => {
  const { ctx } = testSetup;

  const findStats = (accountDid: string) =>
    ctx.db.query.accountStats.findFirst({
      where: eq(schema.accountStats.accountDid, accountDid),
    });

  test("recount-1: メンバーの統計を、保存しているフォロー・投稿の数に合わせる", async () => {
    // arrange
    const { recountMemberStats } = await setupJobTest();
    const member = await registrationFactory(ctx.db).create();
    await followFactory(ctx.db)
      .props({ accountDid: () => member.accountDid })
      .create();
    await followFactory(ctx.db)
      .props({ subjectDid: () => member.accountDid })
      .createList(2);
    await postFactory(ctx.db)
      .props({ accountDid: () => member.accountDid })
      .createList(3);
    await accountStatsFactory(ctx.db)
      .props({
        accountDid: () => member.accountDid,
        followsCount: () => 10,
        followersCount: () => 10,
        postsCount: () => 10,
      })
      .create();

    // act
    await recountMemberStats();

    // assert
    expect(await findStats(member.accountDid)).toMatchObject({
      followsCount: 1,
      followersCount: 2,
      postsCount: 3,
    });
  });

  test("recount-2: メンバーでないアカウントの統計は数え直さない", async () => {
    // arrange
    const { recountMemberStats } = await setupJobTest();
    const stats = await accountStatsFactory(ctx.db)
      .props({ followsCount: () => 10 })
      .create();

    // act
    await recountMemberStats();

    // assert
    expect(await findStats(stats.accountDid)).toMatchObject({
      followsCount: 10,
    });
  });
});
