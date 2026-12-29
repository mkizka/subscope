import { asAtUriString } from "@atproto/syntax";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("ラベル", () => {
  test("labels-1: プロフィールのlabelsに、アカウントのDIDに付いたラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("本文");
    const label = await seed.label(alice, "spam");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.author.labels).toEqual([
      {
        src: label.src,
        uri: alice.did,
        val: "spam",
        cts: label.cts.toISOString(),
      },
    ]);
  });

  test("labels-2: 投稿のlabelsに、投稿に付いたラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("本文");
    const label = await seed.label(post, "porn");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.labels).toEqual([
      {
        src: label.src,
        uri: post.uri,
        val: "porn",
        cts: label.cts.toISOString(),
      },
    ]);
  });

  test("labels-3: プロフィールのlabelsに、プロフィールレコードに付いたラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const profile = await alice.profile({ displayName: "Alice" });
    const post = await alice.post("本文");
    const label = await seed.label(profile, "porn");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.author.labels).toEqual([
      {
        src: label.src,
        uri: profile.uri,
        val: "porn",
        cts: label.cts.toISOString(),
      },
    ]);
  });

  test("labels-4: プロフィールのlabelsに、プロフィールレコードのセルフラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const profile = await alice.profile({ labels: ["bot"] });
    const post = await alice.post("本文");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.author.labels).toEqual([
      {
        src: alice.did,
        uri: profile.uri,
        cid: profile.cid,
        val: "bot",
        cts: profile.createdAt.toISOString(),
      },
    ]);
  });

  test("labels-5: 投稿のlabelsに、投稿レコードのセルフラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("本文", { labels: ["nudity"] });

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.labels).toEqual([
      {
        src: alice.did,
        uri: post.uri,
        cid: post.cid,
        val: "nudity",
        cts: post.createdAt.toISOString(),
      },
    ]);
  });

  test("labels-6: 引用された投稿のlabelsにも、その投稿に付いたラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const quoted = await alice.post("引用元");
    const post = await alice.quote(quoted, "引用");
    const label = await seed.label(quoted, "porn");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.embed).toMatchObject({
      record: {
        labels: [
          {
            src: label.src,
            uri: quoted.uri,
            val: "porn",
            cts: label.cts.toISOString(),
          },
        ],
      },
    });
  });

  test("labels-7: 引用された投稿のlabelsにも、その投稿のセルフラベルを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const quoted = await alice.post("引用元", { labels: ["porn"] });
    const post = await alice.quote(quoted, "引用");

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.embed).toMatchObject({
      record: {
        labels: [
          {
            src: alice.did,
            uri: quoted.uri,
            cid: quoted.cid,
            val: "porn",
            cts: quoted.createdAt.toISOString(),
          },
        ],
      },
    });
  });
});
