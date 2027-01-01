import { asAtUriString } from "@atproto/syntax";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import getTimeline from "@repo/client/app/bsky/feed/getTimeline";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

const past = new Date("2024-01-01T00:00:00.000Z");
const now = new Date("2026-01-01T00:00:00.000Z");
const future = new Date("2100-01-01T00:00:00.000Z");

describe("日時", () => {
  test("indexedAt-1: 投稿のindexedAtは、投稿の作成日時と保存した日時の早い方にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const old = await alice.post("過去の投稿", { createdAt: past });
    const ahead = await alice.post("未来の投稿", { createdAt: future });
    await db.update(schema.posts).set({ indexedAt: now });

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(old.uri), asAtUriString(ahead.uri)],
    });

    // assert
    expect(res.posts.map((post) => post.indexedAt)).toEqual([
      past.toISOString(),
      now.toISOString(),
    ]);
  });

  test("indexedAt-2: 引用された投稿のindexedAtも、作成日時と保存した日時の早い方にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const quoted = await alice.post("引用元", { createdAt: past });
    const post = await alice.quote(quoted, "引用");
    await db
      .update(schema.posts)
      .set({ indexedAt: now })
      .where(eq(schema.posts.uri, quoted.uri));

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts[0]?.embed).toMatchObject({
      record: { uri: quoted.uri, indexedAt: past.toISOString() },
    });
  });

  test("indexedAt-3: リポストのreasonのindexedAtも、作成日時と保存した日時の早い方にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const author = await seed.account("author");
    const post = await author.post("本文");
    await viewer.repost(post);
    await db.update(schema.reposts).set({ createdAt: past, indexedAt: now });
    loginAs(viewer.did);

    // act
    const res = await client.call(getTimeline);

    // assert
    expect(res.feed).toMatchObject([
      { reason: { indexedAt: past.toISOString() } },
    ]);
  });
});
