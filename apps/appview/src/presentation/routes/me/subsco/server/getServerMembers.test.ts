import getServerMembers from "@repo/client/me/subsco/server/getServerMembers";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getServerMembers", () => {
  test("getServerMembers-1: メンバーごとにプロフィールを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const serverMember = await seed.member("serverMember");
    await seed.account("account");

    // act
    const res = await client.call(getServerMembers);

    // assert
    expect(res.serverMembers).toMatchObject([
      {
        profile: {
          did: serverMember.did,
          handle: serverMember.handle,
        },
      },
    ]);
  });

  test("getServerMembers-2: メンバーごとに管理者かどうかを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const serverMember = await seed.member("serverMember");

    // act
    const res = await client.call(getServerMembers);

    // assert
    expect(res.serverMembers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          profile: expect.objectContaining({ did: admin.did }),
          isAdmin: true,
        }),
        expect.objectContaining({
          profile: expect.objectContaining({ did: serverMember.did }),
          isAdmin: false,
        }),
      ]),
    );
  });

  test("getServerMembers-3: qを指定すると、表示名かハンドルにqを含むメンバーだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const byName = await seed.member("byName");
    await byName.profile({ displayName: "Needle Name" });
    const byHandle = await seed.member("needle");
    const other = await seed.member("other");
    await other.profile({ displayName: "Other" });

    // act
    const res = await client.call(getServerMembers, { q: "NEEDLE" });

    // assert
    expect(res.serverMembers.map((a) => a.profile.did).sort()).toEqual(
      [byName.did, byHandle.did].sort(),
    );
  });

  test("getServerMembers-4: 新しく登録した順に並べる", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const oldMember = await seed.member("oldMember");
    const newMember = await seed.member("newMember");

    // act
    const res = await client.call(getServerMembers);

    // assert
    expect(res.serverMembers.map((a) => a.profile.did)).toEqual([
      newMember.did,
      oldMember.did,
    ]);
  });

  test("getServerMembers-5: 1ページに収まらないメンバーは、次のページで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const oldMember = await seed.member("oldMember");
    const middleMember = await seed.member("middleMember");
    const newMember = await seed.member("newMember");

    // act
    const firstPage = await client.call(getServerMembers, { limit: 2 });
    const secondPage = await client.call(getServerMembers, {
      limit: 2,
      cursor: firstPage.cursor,
    });

    // assert
    expect(firstPage.serverMembers.map((a) => a.profile.did)).toEqual([
      newMember.did,
      middleMember.did,
    ]);
    expect(secondPage.serverMembers.map((a) => a.profile.did)).toEqual([
      oldMember.did,
    ]);
  });
});
