import getOperator from "@repo/client/me/subsco/server/getOperator";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getOperator", () => {
  test("getOperator-1: 管理者のうち最初に登録したメンバー1人を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    await seed.member("member");
    const second = await seed.admin("second");
    const first = await seed.admin("first");
    await db
      .update(schema.registrations)
      .set({ createdAt: new Date() })
      .where(eq(schema.registrations.accountDid, second.did));

    // act
    const res = await client.call(getOperator);

    // assert
    expect(res.operator).toMatchObject({ did: first.did });
  });

  test("getOperator-2: 管理者がいなければoperatorを含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    await seed.member("member");

    // act
    const res = await client.call(getOperator);

    // assert
    expect(res.operator).toBeUndefined();
  });
});
