import removeMember from "@repo/client/me/subsco/admin/removeMember";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.removeMember", () => {
  test("removeMember-1: 管理者は登録を消さず、400とCannotRemoveAdminを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const promise = client.call(removeMember, { did: admin.did });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "CannotRemoveAdmin",
    });
  });

  test("removeMember-2: 本人とそのフォロー先について、Tapに追加するか外すかを決めるジョブを積む", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const serverMember = await seed.member("serverMember");
    const followee = await seed.account("followee");
    await serverMember.follow(followee);
    loginAs(admin.did);

    // act
    await client.call(removeMember, { did: serverMember.did });

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: serverMember.did },
      { did: followee.did },
    ]);
  });

  test("removeMember-3: 登録を消す", async ({ db, seed }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const serverMember = await seed.member("serverMember");
    loginAs(admin.did);

    // act
    await client.call(removeMember, { did: serverMember.did });

    // assert
    const registrations = await db
      .select()
      .from(schema.registrations)
      .where(eq(schema.registrations.accountDid, serverMember.did));
    expect(registrations).toEqual([]);
  });
});
