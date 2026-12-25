import getBackfillStatuses from "@repo/client/me/subsco/sync/getBackfillStatuses";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { inArray } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.sync.getBackfillStatuses", () => {
  test("getBackfillStatuses-1: メンバーだけを返す", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");
    const followee = await seed.account("followee");
    const other = await seed.account("other");
    await serverMember.follow(followee);
    await db
      .update(schema.accounts)
      .set({ backfillStatus: "completed" })
      .where(inArray(schema.accounts.did, [followee.did, other.did]));

    // act
    const res = await client.call(getBackfillStatuses, {
      dids: [serverMember.did, followee.did, other.did],
    });

    // assert
    expect(res.statuses).toEqual([
      { did: serverMember.did, backfillStatus: "inProgress" },
    ]);
  });

  test("getBackfillStatuses-2: 状態をまだ確認していないアカウントは同期中として返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");

    // act
    const res = await client.call(getBackfillStatuses, {
      dids: [serverMember.did],
    });

    // assert
    expect(res.statuses).toEqual([
      { did: serverMember.did, backfillStatus: "inProgress" },
    ]);
  });

  test("getBackfillStatuses-3: 認証がなくても状態を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");

    // act
    const res = await client.call(getBackfillStatuses, {
      dids: [serverMember.did],
    });

    // assert
    expect(res.statuses).toHaveLength(1);
  });
});
