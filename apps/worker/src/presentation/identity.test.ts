import { asHandle } from "@repo/common/domain";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

describe("アカウントの更新の受信", () => {
  test("account-1: アカウントの状態を保存する", async ({ db, seed }) => {
    // arrange
    const { upsertIdentity } = await setupJobTest(db);
    const alice = await seed.account("alice");

    // act
    await upsertIdentity({ did: alice.did, status: "takendown" });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: alice.did, handle: "alice.test", status: "takendown" },
    ]);
  });

  test("account-2: 状態が deleted のアカウントは、アカウントを削除する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { upsertIdentity } = await setupJobTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");

    // act
    await upsertIdentity({
      did: alice.did,
      handle: alice.handle,
      status: "deleted",
    });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: bob.did },
    ]);
  });

  test("account-3: ハンドルは小文字にそろえて保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { upsertIdentity } = await setupJobTest(db);
    const alice = await seed.account("alice");

    // act
    await upsertIdentity({ did: alice.did, handle: "Renamed.Test" });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: alice.did, handle: "renamed.test" },
    ]);
  });

  test("ハンドルが変わった場合、新しいハンドルを保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { upsertIdentity } = await setupJobTest(db);
    const alice = await seed.account("alice");

    // act
    await upsertIdentity({ did: alice.did, handle: asHandle("renamed.test") });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: alice.did, handle: "renamed.test" },
    ]);
  });

  test("保存していないアカウントでハンドルがない場合、ハンドルなしでアカウントを作成する", async ({
    db,
  }) => {
    // arrange
    const { upsertIdentity } = await setupJobTest(db);

    // act
    await upsertIdentity({ did: "did:plc:alice" });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: "did:plc:alice", handle: null, status: "active" },
    ]);
  });

  test("resolveDid-4: Tapのidentityイベントのハンドルが handle.invalid のときは、DIDドキュメントから解決し直す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { upsertIdentity, didResolver, handleResolver } =
      await setupJobTest(db);
    const alice = await seed.account("alice");
    didResolver.setResolveResult(alice.did, {
      handle: asHandle("renamed.test"),
      signingKey: "test-key",
      pds: new URL("https://example.com"),
    });
    handleResolver.add(asHandle("renamed.test"), alice.did);

    // act
    await upsertIdentity({
      did: alice.did,
      handle: asHandle("handle.invalid"),
      status: "active",
    });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: alice.did, handle: "renamed.test" },
    ]);
  });

  test("index-13: アカウントを保存するときは、管理者権限を書き換えない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { upsertIdentity } = await setupJobTest(db);
    const alice = await seed.account("alice");
    await db
      .update(schema.accounts)
      .set({ isAdmin: true })
      .where(eq(schema.accounts.did, alice.did));

    // act
    await upsertIdentity({ did: alice.did, handle: asHandle("renamed.test") });

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: alice.did, handle: "renamed.test", isAdmin: true },
    ]);
  });
});
