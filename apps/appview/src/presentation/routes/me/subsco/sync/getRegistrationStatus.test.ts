import getRegistrationStatus from "@repo/client/me/subsco/sync/getRegistrationStatus";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.sync.getRegistrationStatus", () => {
  test("getRegistrationStatus-1: 閲覧者がメンバーならisMemberをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");
    loginAs(serverMember.did);

    // act
    const result = await client.call(getRegistrationStatus);

    // assert
    expect(result).toEqual({
      $type: "me.subsco.sync.getRegistrationStatus#member",
      isMember: true,
    });
  });

  test("getRegistrationStatus-2: 閲覧者がメンバーでなければisMemberをfalseにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const account = await seed.account("account");
    loginAs(account.did);

    // act
    const result = await client.call(getRegistrationStatus);

    // assert
    expect(result).toEqual({
      $type: "me.subsco.sync.getRegistrationStatus#notMember",
      isMember: false,
    });
  });
});
