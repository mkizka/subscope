import { asDid } from "@atproto/did";
import addMember from "@repo/client/me/subsco/admin/addMember";
import type { DatabaseClient } from "@repo/common/interface";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.addMember", () => {
  const did = asDid("did:plc:addmembertarget");

  const findRegistration = (db: DatabaseClient, accountDid: string) =>
    db.query.registrations.findFirst({
      where: eq(schema.registrations.accountDid, accountDid),
    });

  const resolved = {
    signingKey: "key",
    handle: "target.test" as const,
    pds: new URL("https://pds.test"),
  };

  test("addMember-1: 指定したアカウントを招待コードなしでメンバーに登録し、Tapに追加する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, didResolver, jobScheduler } =
      await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    didResolver.setResolveResult(did, resolved);

    // act
    await client.call(addMember, { actor: did });

    // assert
    expect(await findRegistration(db, did)).toMatchObject({ inviteCode: null });
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([{ did }]);
  });

  test("addMember-2: ハンドルを指定すると、DIDに解決して登録する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, didResolver, atprotoHandleResolver } =
      await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    didResolver.setResolveResult(did, resolved);
    atprotoHandleResolver.add("target.test", did);

    // act
    await client.call(addMember, { actor: "target.test" });

    // assert
    expect(await findRegistration(db, did)).toBeDefined();
  });

  test("addMember-3: アカウントが見つからなければ400とAccountNotFoundを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);

    // act
    const results = await Promise.allSettled([
      client.call(addMember, { actor: "unknown.test" }),
      client.call(addMember, { actor: "did:plc:unknown" }),
    ]);

    // assert
    expect(results).toMatchObject([
      { reason: { status: 400, error: "AccountNotFound" } },
      { reason: { status: 400, error: "AccountNotFound" } },
    ]);
  });

  test("addMember-4: 登録済みのアカウントは登録せず、400とAlreadyRegisteredを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, didResolver } = await setupApiTest(db);
    const admin = await seed.admin("admin");
    loginAs(admin.did);
    const target = await seed.member("target");
    didResolver.setResolveResult(target.did, resolved);

    // act
    const promise = client.call(addMember, { actor: target.did });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "AlreadyRegistered",
    });
  });

  test("addMember-6: 管理者でなければ403を返す", async ({ db, seed }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.account("viewer");
    loginAs(viewer.did);

    // act
    const promise = client.call(addMember, { actor: did });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 403 });
    expect(await findRegistration(db, did)).toBeUndefined();
  });
});
