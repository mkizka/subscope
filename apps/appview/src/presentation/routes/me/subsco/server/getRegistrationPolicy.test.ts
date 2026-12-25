import getRegistrationPolicy from "@repo/client/me/subsco/server/getRegistrationPolicy";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getRegistrationPolicy", () => {
  test("getRegistrationPolicy-1: 方式を変えていなければ招待コード制を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const result = await client.call(getRegistrationPolicy);

    // assert
    expect(result).toEqual({ mode: "inviteCode" });
  });

  test("getRegistrationPolicy-2: 最大人数制なら、最大人数と、あと何人登録できるかを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    await db
      .insert(schema.registrationPolicy)
      .values({ mode: "memberLimit", maxMembers: 3 });
    await seed.member("member");

    // act
    const result = await client.call(getRegistrationPolicy);

    // assert
    expect(result).toEqual({
      mode: "memberLimit",
      maxMembers: 3,
      availableSlots: 2,
    });
  });
});
