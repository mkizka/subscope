import { asDid } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import registerAdmin from "@repo/client/me/subsco/admin/registerAdmin";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.admin.registerAdmin", () => {
  const requesterDid = asDid("did:plc:requester");

  test("registerAdmin-1: 閲覧者を管理者にし、メンバーにする", async ({
    db,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    loginAs(requesterDid);

    // act
    await client.call(registerAdmin);

    // assert
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.did, requesterDid));
    expect(account?.isAdmin).toBe(true);
    const registrations = await db
      .select()
      .from(schema.registrations)
      .where(eq(schema.registrations.accountDid, requesterDid));
    expect(registrations).toHaveLength(1);
  });

  test("registerAdmin-2: 既に管理者がいれば、400とAdminAlreadyExistsを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    await seed.admin("admin");
    loginAs(requesterDid);

    // act
    const promise = client.call(registerAdmin);

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "AdminAlreadyExists",
    });
  });

  test("registerAdmin-3: 閲覧者とその保存済みのフォロー先をTapに追加するジョブを積む", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    const account = await seed.account("account");
    const followee = await seed.account("followee");
    await account.follow(followee);
    loginAs(account.did);

    // act
    await client.call(registerAdmin);

    // assert
    expect(jobScheduler.getSyncAccountKindJobs()).toEqual([
      { did: account.did },
      { did: followee.did },
    ]);
  });

  test("registerAdmin-4: 閲覧者のプロフィールを取得するジョブを積む", async ({
    db,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    loginAs(requesterDid);

    // act
    await client.call(registerAdmin);

    // assert
    expect(jobScheduler.getFetchRecordJobs()).toEqual([
      {
        uri: AtUri.make(requesterDid, "app.bsky.actor.profile", "self"),
        live: true,
        depth: 0,
      },
    ]);
  });

  test("registerAdmin-5: 閲覧者のハンドルが未取得なら、ハンドルを解決するジョブを積む", async ({
    db,
  }) => {
    // arrange
    const { client, loginAs, jobScheduler } = await setupApiTest(db);
    loginAs(requesterDid);

    // act
    await client.call(registerAdmin);

    // assert
    expect(jobScheduler.getResolveDidJobs()).toEqual([
      { did: requesterDid, live: true },
    ]);
  });
});
