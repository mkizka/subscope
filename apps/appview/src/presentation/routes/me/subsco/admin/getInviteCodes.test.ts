import getInviteCodes from "@repo/client/me/subsco/admin/getInviteCodes";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.getInviteCodes", () => {
  test("getInviteCodes-1: 使用済みの招待コードには、使ったアカウントのprofileViewを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const inviteCode = await seed.inviteCode("used-code");
    const member = await seed.member("member", { inviteCode });
    loginAs(admin.did);

    // act
    const res = await client.call(getInviteCodes);

    // assert
    expect(res.codes).toMatchObject([
      {
        code: inviteCode.code,
        usedBy: { did: member.did },
      },
    ]);
  });

  test("getInviteCodes-2: 使ったアカウントがテイクダウンされていてもprofileViewを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    const inviteCode = await seed.inviteCode("used-code");
    const member = await seed.member("member", { inviteCode });
    await seed.label(member, "!takedown");
    loginAs(admin.did);

    // act
    const res = await client.call(getInviteCodes);

    // assert
    expect(res.codes).toMatchObject([
      {
        code: inviteCode.code,
        usedBy: { did: member.did },
      },
    ]);
  });

  test("getInviteCodes-3: 新しい順に並べ、ページ送りする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    await seed.inviteCode("oldest");
    await seed.inviteCode("middle");
    await seed.inviteCode("newest");
    loginAs(admin.did);

    // act
    const page1 = await client.call(getInviteCodes, { limit: 2 });
    const page2 = await client.call(getInviteCodes, {
      limit: 2,
      cursor: page1.cursor,
    });

    // assert
    expect(page1.codes.map(({ code }) => code)).toEqual(["newest", "middle"]);
    expect(page2.codes.map(({ code }) => code)).toEqual(["oldest"]);
  });
});
