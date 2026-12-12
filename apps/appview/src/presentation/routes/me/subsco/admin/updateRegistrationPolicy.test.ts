import updateRegistrationPolicy from "@repo/client/me/subsco/admin/updateRegistrationPolicy";
import { schema } from "@repo/db";
import { accountFactory, testSetup } from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.updateRegistrationPolicy", () => {
  const { ctx } = testSetup;

  test("updateRegistrationPolicy-1: 指定した方式に変える", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const admin = await accountFactory(ctx.db)
      .props({ isAdmin: () => true })
      .create();
    loginAs(admin.did);

    // act
    await client.call(updateRegistrationPolicy, {
      mode: "memberLimit",
      maxMembers: 10,
    });

    // assert
    const rows = await ctx.db.select().from(schema.registrationPolicy);
    expect(rows).toMatchObject([{ mode: "memberLimit", maxMembers: 10 }]);
  });

  test("updateRegistrationPolicy-2: 最大人数制で最大人数がなければ、400とMaxMembersRequiredを返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const admin = await accountFactory(ctx.db)
      .props({ isAdmin: () => true })
      .create();
    loginAs(admin.did);

    // act
    const promise = client.call(updateRegistrationPolicy, {
      mode: "memberLimit",
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "MaxMembersRequired",
    });
  });

  test("updateRegistrationPolicy-3: 管理者でなければ403を返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const account = await accountFactory(ctx.db).create();
    loginAs(account.did);

    // act
    const promise = client.call(updateRegistrationPolicy, { mode: "open" });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 403 });
  });
});
