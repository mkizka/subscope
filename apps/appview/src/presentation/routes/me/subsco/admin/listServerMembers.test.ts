import listServerMembers from "@repo/client/me/subsco/admin/listServerMembers";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.listServerMembers", () => {
  test("listServerMembers-1: 認証がなければ401を返す", async ({ db }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(listServerMembers);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("listServerMembers-2: 管理者でなければ403を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.account("viewer");
    loginAs(viewer.did);

    // act
    const promise = client.call(listServerMembers);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 403 });
  });

  test("listServerMembers-3: メンバーごとにprofileViewと管理者かどうかを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const serverMember = await seed.member("serverMember");
    loginAs(admin.did);

    // act
    const res = await client.call(listServerMembers);

    // assert
    expect(res.serverMembers).toMatchObject([
      { profile: { did: serverMember.did }, isAdmin: false },
      { profile: { did: admin.did }, isAdmin: true },
    ]);
  });

  test("listServerMembers-4: テイクダウンされたメンバーも含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const serverMember = await seed.member("serverMember");
    await seed.label(serverMember, "!takedown");
    loginAs(admin.did);

    // act
    const res = await client.call(listServerMembers);

    // assert
    expect(res.serverMembers).toMatchObject([
      { profile: { did: serverMember.did } },
      { profile: { did: admin.did } },
    ]);
  });

  test("listServerMembers-5: メンバーごとに登録日時を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    await db
      .update(schema.registrations)
      .set({ createdAt: new Date("2024-01-01T00:00:00.000Z") })
      .where(eq(schema.registrations.accountDid, admin.did));
    loginAs(admin.did);

    // act
    const res = await client.call(listServerMembers);

    // assert
    expect(res.serverMembers).toMatchObject([
      {
        profile: { did: admin.did },
        registeredAt: "2024-01-01T00:00:00.000Z",
      },
    ]);
  });

  test("listServerMembers-6: totalにはページングに関係なくメンバーの総数を入れる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    await seed.member("alice");
    await seed.member("bob");
    loginAs(admin.did);

    // act
    const res = await client.call(listServerMembers, { limit: 1 });

    // assert
    expect(res.serverMembers).toHaveLength(1);
    expect(res.total).toBe(3);
  });

  test("listServerMembers-7: メンバー本人のバックフィルの状態を返し、フォロー先の状態は見ない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const followee = await seed.account("followee");
    await admin.follow(followee);
    await db
      .update(schema.accounts)
      .set({ backfillStatus: "completed" })
      .where(eq(schema.accounts.did, admin.did));
    await db
      .update(schema.accounts)
      .set({ backfillStatus: "error" })
      .where(eq(schema.accounts.did, followee.did));
    loginAs(admin.did);

    // act
    const res = await client.call(listServerMembers);

    // assert
    expect(res.serverMembers).toMatchObject([{ backfillStatus: "completed" }]);
  });

  test("listServerMembers-8: バックフィルの状態をまだ確認していなければinProgressにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const res = await client.call(listServerMembers);

    // assert
    expect(res.serverMembers).toMatchObject([{ backfillStatus: "inProgress" }]);
  });
});
