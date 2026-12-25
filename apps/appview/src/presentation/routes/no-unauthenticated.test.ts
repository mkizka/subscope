import { asAtUriString } from "@atproto/syntax";
import getProfiles from "@repo/client/app/bsky/actor/getProfiles";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import getLocalTimeline from "@repo/client/me/subsco/server/getLocalTimeline";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("ログアウト中に見せない", () => {
  test("noUnauthenticated-1: 認証がなければ、プロフィールのセルフラベルに !no-unauthenticated を付けたアカウントの投稿は応答に含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    await alice.profile({ labels: ["!no-unauthenticated"] });
    const post = await alice.post("ログアウト中に見せない投稿");
    const visiblePost = await bob.post("ほかのアカウントの投稿");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri), asAtUriString(visiblePost.uri)],
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([visiblePost.uri]);
  });

  test("noUnauthenticated-2: 認証がなければ、そのアカウントのリポストは応答に含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    await alice.profile({ labels: ["!no-unauthenticated"] });
    await alice.repost(await bob.post("本文"));

    // act
    const res = await client.call(getLocalTimeline);

    // assert
    expect(res.feed).toEqual([]);
  });

  test("noUnauthenticated-3: 認証があれば、そのアカウントの投稿を応答に含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const viewer = await seed.account("viewer");
    await alice.profile({ labels: ["!no-unauthenticated"] });
    const post = await alice.post("ログアウト中に見せない投稿");
    loginAs(viewer.did);

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("noUnauthenticated-4: そのアカウントのプロフィールは、認証がなくても応答に含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.member("alice");
    await alice.profile({ labels: ["!no-unauthenticated"] });

    // act
    const res = await client.call(getProfiles, { actors: [alice.did] });

    // assert
    expect(res.profiles.map((profile) => profile.did)).toEqual([alice.did]);
  });
});
