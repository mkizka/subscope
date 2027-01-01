import { asDid } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import registerAccount from "@repo/client/me/subsco/sync/registerAccount";
import type { DatabaseClient } from "@repo/common/interface";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

const findRegistration = (db: DatabaseClient, did: string) =>
  db.query.registrations.findFirst({
    where: eq(schema.registrations.accountDid, did),
  });

describe("me.subsco.sync.registerAccount", () => {
  test.beforeEach(async ({ seed }) => {
    await seed.admin("operator");
  });

  test("registerAccount-1: 1つの招待コードは同時に使われても1人しか登録せず、他のリクエストには400を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { createClient, loginAs } = await setupApiTest(db);
    const inviteCode = await seed.inviteCode("invite-code");
    const clients = await Promise.all(
      ["alice", "bob", "carol"].map(async (name) => {
        const account = await seed.account(name);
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

  test.for([
    { name: "指定なし", inviteCode: undefined },
    { name: "存在しない", inviteCode: "not-found" },
    { name: "期限切れ", inviteCode: "expired" },
    { name: "使用済み", inviteCode: "used" },
  ])(
    "registerAccount-3: 招待コード制では、管理者以外は有効な招待コードがなければ登録せず、400とInvalidInviteCodeを返す($name)",
    async ({ inviteCode }, { db, seed }) => {
      // arrange
      const { client, loginAs } = await setupApiTest(db);
      const account = await seed.account("account");
      await seed.inviteCode("expired", {
        expiresAt: new Date(Date.now() - 1000),
      });
      await seed.inviteCode("used", { usedAt: new Date() });
      loginAs(account.did);

      // act
      const promise = client.call(registerAccount, { inviteCode });

      // assert
      await expect(promise).rejects.toMatchObject({
        status: 400,
        error: "InvalidInviteCode",
      });
      expect(await findRegistration(db, account.did)).toBeUndefined();
    },
  );

  test("registerAccount-4: 登録済みのアカウントは登録せず、400とAlreadyRegisteredを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const account = await seed.member("account");
    const inviteCode = await seed.inviteCode("invite-code");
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

  test("registerAccount-5: 管理者は方式に関係なく、招待コードなしで登録する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    await db
      .insert(schema.registrationPolicy)
      .values({ mode: "memberLimit", maxMembers: 2 });
    await seed.member("member");
    const admin = await seed.account("admin");
    await db
      .update(schema.accounts)
      .set({ isAdmin: true })
      .where(eq(schema.accounts.did, admin.did));
    loginAs(admin.did);

    // act
    await client.call(registerAccount, {});

    // assert
    expect(await findRegistration(db, admin.did)).toMatchObject({
      inviteCode: null,
    });
  });

  test("registerAccount-6: 登録に使った招待コードを使用済みにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const account = await seed.account("account");
    const inviteCode = await seed.inviteCode("invite-code");
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    const updated = await db.query.inviteCodes.findFirst({
      where: eq(schema.inviteCodes.code, inviteCode.code),
    });
    expect(updated?.usedAt).toBeInstanceOf(Date);
  });

  test("registerAccount-7: 登録したアカウントをTapに追加する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    const account = await seed.account("account");
    const inviteCode = await seed.inviteCode("invite-code");
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: account.did },
    ]);
  });

  test("registerAccount-8: まだ保存していないアカウントも登録する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const did = "did:plc:notindexedyet";
    const inviteCode = await seed.inviteCode("invite-code");
    loginAs(did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    expect(await findRegistration(db, did)).toMatchObject({
      inviteCode: inviteCode.code,
    });
  });

  test("registerAccount-9: 登録したアカウントの保存済みのフォロー先を、追跡アカウントにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    const account = await seed.account("account");
    const followee = await seed.account("followee");
    await account.follow(followee);
    const inviteCode = await seed.inviteCode("invite-code");
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: account.did },
      { did: followee.did },
    ]);
  });

  test("registerAccount-10: 最大人数制では、メンバーが最大人数に達していれば登録せず、400とMemberLimitReachedを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    await db
      .insert(schema.registrationPolicy)
      .values({ mode: "memberLimit", maxMembers: 2 });
    await seed.member("member");
    const account = await seed.account("account");
    loginAs(account.did);

    // act
    const promise = client.call(registerAccount, {});

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "MemberLimitReached",
    });
  });

  test("registerAccount-11: 最大人数制では、同時に登録されても最大人数を超えて登録しない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { createClient, loginAs } = await setupApiTest(db);
    await db
      .insert(schema.registrationPolicy)
      .values({ mode: "memberLimit", maxMembers: 2 });
    const clients = await Promise.all(
      ["alice", "bob", "carol"].map(async (name) => {
        const account = await seed.account(name);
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

  test("registerAccount-12: 招待コード制でなければ、招待コードなしで登録する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    await db.insert(schema.registrationPolicy).values({ mode: "open" });
    const account = await seed.account("account");
    loginAs(account.did);

    // act
    await client.call(registerAccount, {});

    // assert
    expect(await findRegistration(db, account.did)).toMatchObject({
      inviteCode: null,
    });
  });

  test("registerAccount-13: 招待コード制でなければ、招待コードを指定しても使用済みにしない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    await db.insert(schema.registrationPolicy).values({ mode: "open" });
    const account = await seed.account("account");
    const inviteCode = await seed.inviteCode("invite-code");
    loginAs(account.did);

    // act
    await client.call(registerAccount, { inviteCode: inviteCode.code });

    // assert
    const updated = await db.query.inviteCodes.findFirst({
      where: eq(schema.inviteCodes.code, inviteCode.code),
    });
    expect(updated?.usedAt).toBeNull();
  });
});

describe("me.subsco.sync.registerAccount(管理者がまだいないサーバー)", () => {
  const requesterDid = asDid("did:plc:requester");

  test("registerAccount-14: 管理者がまだいなければ、方式に関係なく、閲覧者を最初の管理者にしてメンバーにする", async ({
    db,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    loginAs(requesterDid);

    // act
    await client.call(registerAccount, {});

    // assert
    const account = await db.query.accounts.findFirst({
      where: eq(schema.accounts.did, requesterDid),
    });
    expect(account?.isAdmin).toBe(true);
    expect(await findRegistration(db, requesterDid)).toMatchObject({
      inviteCode: null,
    });
  });

  test("registerAccount-15: 最初の管理者にした閲覧者のプロフィールを取得する", async ({
    db,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    loginAs(requesterDid);

    // act
    await client.call(registerAccount, {});

    // assert
    expect(jobScheduler.getFetchRecordJobs()).toEqual([
      {
        uri: AtUri.make(requesterDid, "app.bsky.actor.profile", "self"),
        live: true,
        depth: 0,
      },
    ]);
  });

  test("registerAccount-16: 最初の管理者にした閲覧者のハンドルが未取得なら、ハンドルを解決する", async ({
    db,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    loginAs(requesterDid);

    // act
    await client.call(registerAccount, {});

    // assert
    expect(jobScheduler.getResolveDidJobs()).toEqual([
      { did: requesterDid, live: true },
    ]);
  });
});
