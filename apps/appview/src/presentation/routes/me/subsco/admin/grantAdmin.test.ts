import grantAdmin from "@repo/client/me/subsco/admin/grantAdmin";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.grantAdmin", () => {
  test("grantAdmin-1: 指定したメンバーを管理者にする", async ({ db, seed }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    const member = await seed.member("member");

    // act
    await client.call(grantAdmin, { did: member.did });

    // assert
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.did, member.did));
    expect(account?.isAdmin).toBe(true);
  });

  test("grantAdmin-2: メンバーでなければ400とNotMemberを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    const account = await seed.account("account");

    // act
    const promise = client.call(grantAdmin, { did: account.did });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotMember",
    });
  });
});
