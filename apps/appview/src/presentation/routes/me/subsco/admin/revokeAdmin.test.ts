import { asDid } from "@atproto/did";
import revokeAdmin from "@repo/client/me/subsco/admin/revokeAdmin";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.revokeAdmin", () => {
  test("revokeAdmin-1: 指定した管理者を管理者から外す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    const target = await seed.admin("target");

    // act
    await client.call(revokeAdmin, { did: target.did });

    // assert
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.did, target.did));
    expect(account?.isAdmin).toBe(false);
  });

  test("revokeAdmin-2: 自分自身なら400とCannotRevokeSelfを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const promise = client.call(revokeAdmin, { did: admin.did });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "CannotRevokeSelf",
    });
  });

  test("revokeAdmin-3: メンバーでなければ400とNotMemberを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const promise = client.call(revokeAdmin, {
      did: asDid("did:plc:notfound"),
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotMember",
    });
  });
});
