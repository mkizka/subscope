import { asAtUriString } from "@atproto/syntax";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("ラベラーの指定", () => {
  test("labelers-1: labelsには、指定されたラベラーのラベルだけを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const labelerA = await seed.account("labelera");
    const labelerB = await seed.account("labelerb");
    const post = await alice.post("本文");
    await labelerA.label(post, "spam");
    await labelerB.label(post, "porn");

    // act
    const res = await client.xrpc(getPosts, {
      params: { uris: [asAtUriString(post.uri)] },
      headers: { "atproto-accept-labelers": labelerA.did },
    });

    // assert
    expect(res.body.posts[0]?.labels?.map((label) => label.src)).toEqual([
      labelerA.did,
    ]);
  });

  test.for([undefined, "invalid"])(
    "labelers-2: ヘッダーがないか不正なときは、すべてのラベラーのラベルを含める(%s)",
    async (header, { db, seed }) => {
      // arrange
      const { client } = await setupApiTest(db);
      const alice = await seed.account("alice");
      const labelerA = await seed.account("labelera");
      const labelerB = await seed.account("labelerb");
      const post = await alice.post("本文");
      await labelerA.label(post, "spam");
      await labelerB.label(post, "porn");

      // act
      const res = await client.xrpc(getPosts, {
        params: { uris: [asAtUriString(post.uri)] },
        headers:
          header === undefined ? {} : { "atproto-accept-labelers": header },
      });

      // assert
      expect(
        res.body.posts[0]?.labels?.map((label) => label.src).sort(),
      ).toEqual([labelerA.did, labelerB.did]);
    },
  );

  test("labelers-3: 指定されたラベラーを、応答の atproto-content-labelers ヘッダーで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const labelerA = await seed.account("labelera");
    const labelerB = await seed.account("labelerb");
    const post = await alice.post("本文");

    // act
    const res = await client.xrpc(getPosts, {
      params: { uris: [asAtUriString(post.uri)] },
      headers: {
        "atproto-accept-labelers": `${labelerA.did};redact, ${labelerB.did}`,
      },
    });

    // assert
    expect(res.headers.get("atproto-content-labelers")).toBe(
      `${labelerA.did};redact,${labelerB.did}`,
    );
  });

  test("labelers-4: テイクダウンは、指定されていないラベラーのラベルでも適用する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const labelerA = await seed.account("labelera");
    const labelerB = await seed.account("labelerb");
    const post = await alice.post("本文");
    await labelerB.label(post, "!takedown");

    // act
    const res = await client.xrpc(getPosts, {
      params: { uris: [asAtUriString(post.uri)] },
      headers: { "atproto-accept-labelers": labelerA.did },
    });

    // assert
    expect(res.body.posts).toEqual([]);
  });
});
