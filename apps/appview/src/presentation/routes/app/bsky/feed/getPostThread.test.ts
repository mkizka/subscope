import { asAtUriString } from "@atproto/syntax";
import getPostThread from "@repo/client/app/bsky/feed/getPostThread";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getPostThread", () => {
  test("getPostThread-1: 指定した投稿の親投稿とリプライをthreadViewPostに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const target = await alice.reply(root, "ターゲット");
    const reply = await alice.reply(target, "リプライ");

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(target.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      $type: "app.bsky.feed.defs#threadViewPost",
      post: { uri: target.uri },
      parent: { post: { uri: root.uri } },
      replies: [{ post: { uri: reply.uri } }],
    });
  });

  test("getPostThread-3: スレッド主がいいねした投稿は、そのいいねのURIをthreadContext.rootAuthorLikeに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const root = await alice.post("ルート");
    const liked = await bob.reply(root, "いいねされたリプライ");
    const notLiked = await bob.reply(root, "いいねされていないリプライ");
    const like = await alice.like(liked);

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      replies: [
        {
          post: { uri: liked.uri },
          threadContext: { rootAuthorLike: like.uri },
        },
        { post: { uri: notLiked.uri }, threadContext: {} },
      ],
    });
    expect(res.thread).not.toHaveProperty(
      "replies.1.threadContext.rootAuthorLike",
    );
  });

  test("getPostThread-5: リプライを古い順に並べる", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const newer = await alice.reply(root, "新しいリプライ");
    const older = await alice.reply(root, "古いリプライ");
    await db
      .update(schema.posts)
      .set({ createdAt: root.createdAt })
      .where(eq(schema.posts.uri, older.uri));

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      replies: [{ post: { uri: older.uri } }, { post: { uri: newer.uri } }],
    });
  });

  test("getPostThread-6: 1つの投稿へのリプライは20件まで含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    for (let i = 0; i < 21; i++) {
      await alice.reply(root, `リプライ${i}`);
    }

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toHaveProperty("replies.length", 20);
  });

  test("threadgate-8: 返信制限に違反した返信は、スレッドのリプライに含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const reply = await alice.reply(root, "リプライ");
    const violating = await alice.reply(root, "違反したリプライ");
    await db
      .update(schema.posts)
      .set({ violatesThreadgate: true })
      .where(eq(schema.posts.uri, violating.uri));

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      replies: [{ post: { uri: reply.uri } }],
    });
  });

  test("threadgate-9: 返信制限に違反した返信をスレッドの中心にしたときは、親投稿とリプライを含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const violating = await alice.reply(root, "違反したリプライ");
    await db
      .update(schema.posts)
      .set({ violatesThreadgate: true })
      .where(eq(schema.posts.uri, violating.uri));
    await alice.reply(violating, "違反したリプライへのリプライ");

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(violating.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      post: { uri: violating.uri },
      replies: [],
    });
    expect(res.thread).not.toHaveProperty("parent");
  });

  test("getPostThread-2: 存在しない投稿には400とNotFoundを返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getPostThread, {
      uri: "at://did:plc:notfound/app.bsky.feed.post/notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotFound",
    });
  });

  test("getPostThread-4: ハンドルを解決できないURIは、存在しない投稿として扱う", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getPostThread, {
      uri: "at://notfound.example/app.bsky.feed.post/notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotFound",
    });
  });

  test("getPostThread-7: URIのDIDの代わりにハンドルでも投稿を指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("本文");

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(post.uri.replace(alice.did, alice.handle)),
    });

    // assert
    expect(res.thread).toMatchObject({ post: { uri: post.uri } });
  });
});
