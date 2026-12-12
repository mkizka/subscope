import getRegistrationPolicy from "@repo/client/me/subsco/server/getRegistrationPolicy";
import { schema } from "@repo/db";
import {
  accountFactory,
  registrationFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getRegistrationPolicy", () => {
  const { ctx } = testSetup;

  test("getRegistrationPolicy-1: 方式を変えていなければ招待コード制を返す", async () => {
    // arrange
    const { client } = await setupApiTest();

    // act
    const result = await client.call(getRegistrationPolicy);

    // assert
    expect(result).toEqual({ mode: "inviteCode" });
  });

  test("getRegistrationPolicy-2: 最大人数制なら、最大人数と、あと何人登録できるかを返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    await ctx.db
      .insert(schema.registrationPolicy)
      .values({ mode: "memberLimit", maxMembers: 3 });
    const member = await accountFactory(ctx.db).create();
    await registrationFactory(ctx.db)
      .vars({ account: () => member })
      .create();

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
