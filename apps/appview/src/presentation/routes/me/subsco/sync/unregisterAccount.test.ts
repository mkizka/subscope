import unregisterAccount from "@repo/client/me/subsco/sync/unregisterAccount";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.sync.unregisterAccount", () => {
  test("unregisterAccount-1: 本人をTapから外し、本人とそのフォロー先が追跡アカウントかを見直す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");
    const followee = await seed.account("followee");
    await serverMember.follow(followee);
    loginAs(serverMember.did);

    // act
    await client.call(unregisterAccount);

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: serverMember.did },
      { did: followee.did },
    ]);
  });

  test("unregisterAccount-2: 登録を消し、使った招待コードは使用済みのまま残す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const usedAt = new Date("2025-01-01T00:00:00.000Z");
    const inviteCode = await seed.inviteCode("invite-code", { usedAt });
    const serverMember = await seed.member("serverMember", { inviteCode });
    loginAs(serverMember.did);

    // act
    await client.call(unregisterAccount);

    // assert
    const registrations = await db
      .select()
      .from(schema.registrations)
      .where(eq(schema.registrations.accountDid, serverMember.did));
    expect(registrations).toEqual([]);
    const [savedInviteCode] = await db
      .select()
      .from(schema.inviteCodes)
      .where(eq(schema.inviteCodes.code, inviteCode.code));
    expect(savedInviteCode?.usedAt).toEqual(usedAt);
  });

  test("unregisterAccount-3: メンバーでなければ400とNotMemberを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const account = await seed.account("account");
    loginAs(account.did);

    // act
    const promise = client.call(unregisterAccount);

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotMember",
    });
  });
});
