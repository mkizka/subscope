import getSetupStatus from "@repo/client/me/subsco/server/getSetupStatus";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getSetupStatus", () => {
  test("getSetupStatus-1: 管理者が未登録ならinitializedをfalseにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    await seed.account("account");

    // act
    const result = await client.call(getSetupStatus);

    // assert
    expect(result).toEqual({ initialized: false });
  });

  test("getSetupStatus-2: 管理者が登録済みならinitializedをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    await seed.admin("admin");

    // act
    const result = await client.call(getSetupStatus);

    // assert
    expect(result).toEqual({ initialized: true });
  });
});
