import registerAccount from "@repo/client/me/subsco/sync/registerAccount";
import { schema } from "@repo/db";
import {
  accountFactory,
  followFactory,
  inviteCodeFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.sync.registerAccount", () => {
  const { ctx } = testSetup;

  const setPolicy = (values: typeof schema.registrationPolicy.$inferInsert) =>
    ctx.db.insert(schema.registrationPolicy).values(values);

  const findRegistration = (did: string) =>
    ctx.db.query.registrations.findFirst({
      where: eq(schema.registrations.accountDid, did),
    });

  test("registerAccount-1: 1つの招待コードは同時に使われても1人しか登録せず、他のリクエストには400を返す", async () => {
    // arrange
    const { createClient, loginAs } = await setupApiTest();
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    const clients = await Promise.all(
      [0, 1, 2].map(async () => {
        const account = await accountFactory(ctx.db).create();
        const client = createClient();
        loginAs(account.did, client);
        return client;
      }),
    );

    // act
    const results = await Promise.allSettled(
      clients.map((client) =>
        client.call(registerAccount, { inviteCode: inviteCode.code }),
      ),
    );

    // assert
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toMatchObject([
      { reason: { status: 400 } },
      { reason: { status: 400 } },
    ]);
  });

  test.each([
    { name: "指定なし", code: () => Promise.resolve(undefined) },
    { name: "存在しない", code: () => Promise.resolve("not-found") },
    {
      name: "期限切れ",
      code: async () =>
        (
          await inviteCodeFactory(ctx.db)
            .props({ expiresAt: () => new Date(Date.now() - 1000) })
            .create()
        ).code,
    },
    {
      name: "使用済み",
      code: async () =>
        (
          await inviteCodeFactory(ctx.db)
            .props({ usedAt: () => new Date() })
            .create()
        ).code,
    },
  ])(
    "registerAccount-3: 招待コード制では、管理者以外は有効な招待コードがなければ登録せず、400とInvalidInviteCodeを返す($name)",
    async ({ code }) => {
      // arrange
      const { client, loginAs } = await setupApiTest();
      const account = await accountFactory(ctx.db).create();
      const inviteCode = await code();
      loginAs(account.did);

      // act
      const promise = client.call(registerAccount, { inviteCode });

      // assert
      await expect(promise).rejects.toMatchObject({
        status: 400,
        error: "InvalidInviteCode",
      });
      expect(await findRegistration(account.did)).toBeUndefined();
    },
  );

  test("registerAccount-4: 登録済みのアカウントは登録せず、400とAlreadyRegisteredを返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const account = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    loginAs(account.did);

    // act
    const promise = client.call(registerAccount, {
      inviteCode: inviteCode.code,
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "AlreadyRegistered",
    });
  });

  test("registerAccount-5: 管理者は方式に関係なく、招待コードなしで登録する", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    await setPolicy({ mode: "memberLimit", maxMembers: 1 });
    await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const admin = await accountFactory(ctx.db)
      .props({ isAdmin: () => true })
      .create();
    loginAs(admin.did);

    // act
    await client.call(registerAccount, {});

    // assert
    expect(await findRegistration(admin.did)).toMatchObject({
      inviteCode: null,
    });
  });

  test("registerAccount-6: 登録に使った招待コードを使用済みにする", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const account = await accountFactory(ctx.db).create();
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    const updated = await ctx.db.query.inviteCodes.findFirst({
      where: eq(schema.inviteCodes.code, inviteCode.code),
    });
    expect(updated?.usedAt).toBeInstanceOf(Date);
  });

  test("registerAccount-7: 登録したアカウントをTapに追加する", async () => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest();
    const account = await accountFactory(ctx.db).create();
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: account.did },
    ]);
  });

  test("registerAccount-8: まだ保存していないアカウントも登録する", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const did = "did:plc:notindexedyet";
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    loginAs(did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    expect(await findRegistration(did)).toMatchObject({
      inviteCode: inviteCode.code,
    });
  });

  test("registerAccount-9: 登録したアカウントの保存済みのフォロー先を、追跡アカウントにする", async () => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest();
    const account = await accountFactory(ctx.db).create();
    const followee = await accountFactory(ctx.db).create();
    await followFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.graph.follow")
            .vars({ account: () => account })
            .create(),
        followee: () => followee,
      })
      .create();
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: account.did },
      { did: followee.did },
    ]);
  });

  test("registerAccount-10: 最大人数制では、メンバーが最大人数に達していれば登録せず、400とMemberLimitReachedを返す", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    await setPolicy({ mode: "memberLimit", maxMembers: 1 });
    await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const account = await accountFactory(ctx.db).create();
    loginAs(account.did);

    // act
    const promise = client.call(registerAccount, {});

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "MemberLimitReached",
    });
  });

  test("registerAccount-11: 最大人数制では、同時に登録されても最大人数を超えて登録しない", async () => {
    // arrange
    const { createClient, loginAs } = await setupApiTest();
    await setPolicy({ mode: "memberLimit", maxMembers: 1 });
    const clients = await Promise.all(
      [0, 1, 2].map(async () => {
        const account = await accountFactory(ctx.db).create();
        const client = createClient();
        loginAs(account.did, client);
        return client;
      }),
    );

    // act
    const results = await Promise.allSettled(
      clients.map((client) => client.call(registerAccount, {})),
    );

    // assert
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toMatchObject([
      { reason: { status: 400, error: "MemberLimitReached" } },
      { reason: { status: 400, error: "MemberLimitReached" } },
    ]);
  });

  test("registerAccount-12: 招待コード制でなければ、招待コードなしで登録する", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    await setPolicy({ mode: "open" });
    const account = await accountFactory(ctx.db).create();
    loginAs(account.did);

    // act
    await client.call(registerAccount, {});

    // assert
    expect(await findRegistration(account.did)).toMatchObject({
      inviteCode: null,
    });
  });

  test("registerAccount-13: 招待コード制でなければ、招待コードを指定しても使用済みにしない", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    await setPolicy({ mode: "open" });
    const account = await accountFactory(ctx.db).create();
    const inviteCode = await inviteCodeFactory(ctx.db).create();
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    const updated = await ctx.db.query.inviteCodes.findFirst({
      where: eq(schema.inviteCodes.code, inviteCode.code),
    });
    expect(updated?.usedAt).toBeNull();
  });
});
