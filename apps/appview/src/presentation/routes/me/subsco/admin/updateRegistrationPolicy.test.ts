import updateRegistrationPolicy from "@repo/client/me/subsco/admin/updateRegistrationPolicy";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.updateRegistrationPolicy", () => {
  test("updateRegistrationPolicy-1: 指定した方式に変える", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    await client.call(updateRegistrationPolicy, {
      mode: "memberLimit",
      maxMembers: 10,
    });

    // assert
    const rows = await db.select().from(schema.registrationPolicy);
    expect(rows).toMatchObject([{ mode: "memberLimit", maxMembers: 10 }]);
  });

  test("updateRegistrationPolicy-2: 最大人数制で最大人数がなければ、400とMaxMembersRequiredを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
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

  test("updateRegistrationPolicy-3: 管理者でなければ403を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const account = await seed.account("account");
    loginAs(account.did);

    // act
    const promise = client.call(updateRegistrationPolicy, { mode: "open" });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 403 });
  });
});
