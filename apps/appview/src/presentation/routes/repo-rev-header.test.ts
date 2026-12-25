import type { Did } from "@atproto/did";
import { type Client, XrpcResponseError } from "@atproto/lex";
import { asAtUriString } from "@atproto/syntax";
import getProfile from "@repo/client/app/bsky/actor/getProfile";
import getProfiles from "@repo/client/app/bsky/actor/getProfiles";
import getActorLikes from "@repo/client/app/bsky/feed/getActorLikes";
import getAuthorFeed from "@repo/client/app/bsky/feed/getAuthorFeed";
import getListFeed from "@repo/client/app/bsky/feed/getListFeed";
import getPostThread from "@repo/client/app/bsky/feed/getPostThread";
import getTimeline from "@repo/client/app/bsky/feed/getTimeline";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { assert, describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("atproto-repo-revヘッダー", () => {
  const requests: Record<
    string,
    (
      client: Client,
      viewer: { did: Did; postUri: string },
    ) => Promise<{ headers: Headers }>
  > = {
    getProfile: (client, { did }) =>
      client.xrpc(getProfile, { params: { actor: did } }),
    getProfiles: (client, { did }) =>
      client.xrpc(getProfiles, { params: { actors: [did] } }),
    getTimeline: (client) => client.xrpc(getTimeline, { params: {} }),
    getListFeed: (client, { did }) =>
      client.xrpc(getListFeed, {
        params: { list: asAtUriString(`at://${did}/app.bsky.graph.list/1`) },
      }),
    getPostThread: (client, { postUri }) =>
      client.xrpc(getPostThread, { params: { uri: asAtUriString(postUri) } }),
    getAuthorFeed: (client, { did }) =>
      client.xrpc(getAuthorFeed, { params: { actor: did } }),
    getActorLikes: (client, { did }) =>
      client.xrpc(getActorLikes, { params: { actor: did } }),
  };

  test.for(Object.entries(requests))(
    "repoRevHeader-1: ログイン中なら、本人のrevを応答のatproto-repo-revヘッダーで返す(%s)",
    async ([, request], { db, seed }) => {
      // arrange
      const { client, loginAs } = await setupApiTest(db);
      const viewer = await seed.member("viewer");
      const post = await viewer.post("本文");
      await db
        .update(schema.accounts)
        .set({ rev: "3kabc" })
        .where(eq(schema.accounts.did, viewer.did));
      loginAs(viewer.did);

      // act
      const res = await request(client, { did: viewer.did, postUri: post.uri });

      // assert
      expect(res.headers.get("atproto-repo-rev")).toBe("3kabc");
    },
  );

  test("repoRevHeader-2: revを記録していないときは、ヘッダーを付けない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    loginAs(viewer.did);

    // act
    const res = await client.xrpc(getTimeline, { params: {} });

    // assert
    expect(res.headers.get("atproto-repo-rev")).toBeNull();
  });

  test("repoRevHeader-3: getPostThreadは、投稿が見つからないエラーでもヘッダーを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    await db
      .update(schema.accounts)
      .set({ rev: "3kabc" })
      .where(eq(schema.accounts.did, viewer.did));
    loginAs(viewer.did);

    // act
    const error = await client
      .xrpc(getPostThread, {
        params: { uri: "at://did:plc:notfound/app.bsky.feed.post/notfound" },
      })
      .catch((e: unknown) => e);

    // assert
    assert(error instanceof XrpcResponseError);
    expect(error.response.headers.get("atproto-repo-rev")).toBe("3kabc");
  });
});
