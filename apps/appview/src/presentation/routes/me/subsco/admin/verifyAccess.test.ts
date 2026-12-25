import verifyAccess from "@repo/client/me/subsco/admin/verifyAccess";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.verifyAccess", () => {
  test("verifyAccess-1: 管理者ならstatusをauthorizedにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const result = await client.call(verifyAccess);

    // assert
    expect(result).toEqual({ status: "authorized" });
  });

  test("verifyAccess-2: 管理者でなければstatusをunauthorizedにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    await seed.admin("admin");
    const account = await seed.account("account");
    loginAs(account.did);

    // act
    const result = await client.call(verifyAccess);

    // assert
    expect(result).toEqual({ status: "unauthorized" });
  });
});
