import { asAtUriString } from "@atproto/syntax";
import getProfiles from "@repo/client/app/bsky/actor/getProfiles";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import getLocalTimeline from "@repo/client/me/subsco/server/getLocalTimeline";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("テイクダウン", () => {
  test.for(["!takedown", "!suspend"])(
    "takedown-1: !takedown か !suspend のラベルが付いたアカウントと投稿は応答に含めない(%s)",
    async (val, { db, seed }) => {
      // arrange
      const { client } = await setupApiTest(db);
      const alice = await seed.account("alice");
      const bob = await seed.account("bob");
      const post = await bob.post("ラベルが付いた投稿");
      const visiblePost = await bob.post("ラベルのない投稿");
      await seed.label(alice, val);
      await seed.label(post, val);

      // act
      const { profiles } = await client.call(getProfiles, {
        actors: [alice.did, bob.did],
      });
      const { posts } = await client.call(getPosts, {
        uris: [asAtUriString(post.uri), asAtUriString(visiblePost.uri)],
      });

      // assert
      expect(profiles.map(({ did }) => did)).toEqual([bob.did]);
      expect(posts.map(({ uri }) => uri)).toEqual([visiblePost.uri]);
    },
  );

  test("takedown-2: テイクダウンされたアカウントの投稿は応答に含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("テイクダウンされたアカウントの投稿");
    const visiblePost = await bob.post("ほかのアカウントの投稿");
    await seed.label(alice, "!takedown");

    // act
    const { posts } = await client.call(getPosts, {
      uris: [asAtUriString(post.uri), asAtUriString(visiblePost.uri)],
    });

    // assert
    expect(posts.map(({ uri }) => uri)).toEqual([visiblePost.uri]);
  });

  test("takedown-3: 期限が切れたラベルは無視する", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("本文");
    const label = await seed.label(post, "!takedown");
    await db
      .update(schema.labels)
      .set({ exp: new Date(Date.now() - 1000) })
      .where(eq(schema.labels.uri, label.uri));

    // act
    const { posts } = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(posts).toMatchObject([{ uri: post.uri, labels: [] }]);
  });

  test.for(["takendown", "suspended", "deactivated"] as const)(
    "takedown-4: PDSでテイクダウン・停止・無効化されたアカウントとその投稿は応答に含めない(%s)",
    async (status, { db, seed }) => {
      // arrange
      const { client } = await setupApiTest(db);
      const alice = await seed.account("alice");
      const bob = await seed.account("bob");
      const post = await alice.post("停止されたアカウントの投稿");
      const visiblePost = await bob.post("ほかのアカウントの投稿");
      await db
        .update(schema.accounts)
        .set({ status })
        .where(eq(schema.accounts.did, alice.did));

      // act
      const { profiles } = await client.call(getProfiles, {
        actors: [alice.did, bob.did],
      });
      const { posts } = await client.call(getPosts, {
        uris: [asAtUriString(post.uri), asAtUriString(visiblePost.uri)],
      });

      // assert
      expect(profiles.map(({ did }) => did)).toEqual([bob.did]);
      expect(posts.map(({ uri }) => uri)).toEqual([visiblePost.uri]);
    },
  );

  test("takedown-5: テイクダウンされたアカウントのリポストは応答に含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const member = await seed.member("member");
    const bob = await seed.account("bob");
    await member.repost(await bob.post("本文"));
    await seed.label(member, "!takedown");

    // act
    const res = await client.call(getLocalTimeline);

    // assert
    expect(res.feed).toEqual([]);
  });
});
