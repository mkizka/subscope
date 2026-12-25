import deleteInviteCode from "@repo/client/me/subsco/admin/deleteInviteCode";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.deleteInviteCode", () => {
  test("deleteInviteCode-1: 存在しない招待コードなら400とInviteCodeNotFoundを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const promise = client.call(deleteInviteCode, {
      code: "notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "InviteCodeNotFound",
    });
  });

  test("deleteInviteCode-2: 使用済みの招待コードなら400とInviteCodeAlreadyUsedを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    const inviteCode = await seed.inviteCode("used-code", {
      usedAt: new Date(),
    });

    // act
    const promise = client.call(deleteInviteCode, {
      code: inviteCode.code,
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "InviteCodeAlreadyUsed",
    });
  });
});
