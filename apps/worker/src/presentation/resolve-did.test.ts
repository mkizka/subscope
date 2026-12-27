import type { Did } from "@atproto/did";
import { asDid } from "@atproto/did";
import { asHandle } from "@repo/common/domain";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const didDocument = (handle: string) => ({
  handle: asHandle(handle),
  signingKey: "test-key",
  pds: new URL("https://example.com"),
});

describe("ハンドルの解決", () => {
  const did: Did = "did:plc:alice";

  test("resolveDid-1: DIDドキュメントのハンドルは、同じDIDに解決できるときだけ保存する", async ({
    db,
  }) => {
    // arrange
    const { resolveDid, didResolver, handleResolver } = await setupJobTest(db);
    didResolver.setResolveResult(did, didDocument("alice.test"));
    handleResolver.add(asHandle("alice.test"), did);

    // act
    await resolveDid(did);

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did, handle: "alice.test" },
    ]);
  });

  test("resolveDid-2: ハンドルが同じDIDに解決できないときは handle.invalid を保存する", async ({
    db,
  }) => {
    // arrange
    const { resolveDid, didResolver, handleResolver } = await setupJobTest(db);
    didResolver.setResolveResult(did, didDocument("bob.test"));
    handleResolver.add(asHandle("bob.test"), asDid("did:plc:bob"));

    // act
    await resolveDid(did);

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did, handle: "handle.invalid" },
    ]);
  });

  test("resolveDid-3: handle.invalid 以外のハンドルを持つアカウントは上書きしない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { resolveDid, didResolver, handleResolver } = await setupJobTest(db);
    const alice = await seed.account("alice");
    didResolver.setResolveResult(alice.did, didDocument("renamed.test"));
    handleResolver.add(asHandle("renamed.test"), alice.did);

    // act
    await resolveDid(alice.did);

    // assert
    expect(await db.select().from(schema.accounts)).toMatchObject([
      { did: alice.did, handle: "alice.test" },
    ]);
  });

  test("resolveDid-5: DIDが登録されていないときは、再試行せずに終える", async ({
    db,
  }) => {
    // arrange
    const { resolveDid } = await setupJobTest(db);

    // act & assert
    await expect(resolveDid(did)).resolves.toBeUndefined();
  });
});
