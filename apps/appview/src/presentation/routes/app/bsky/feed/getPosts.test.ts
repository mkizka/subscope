import { asAtUriString } from "@atproto/syntax";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import { test } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect, onTestFinished, vi } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

const uris = (...posts: { uri: string }[]) => ({
  uris: posts.map((post) => asAtUriString(post.uri)),
});

describe("app.bsky.feed.getPosts", () => {
  test("getPosts-1: 指定したURIの順に投稿を並べる", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const first = await alice.post("1件目");
    const second = await alice.post("2件目");

    // act
    const res = await client.call(getPosts, uris(second, first));

    // assert
    expect(res.posts.map((post) => post.uri)).toEqual([second.uri, first.uri]);
  });

  test("getPosts-2: 存在しない投稿は含めない", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("投稿");

    // act
    const res = await client.call(
      getPosts,
      uris({ uri: "at://did:plc:notfound/app.bsky.feed.post/notfound" }, post),
    );

    // assert
    expect(res.posts.map((post) => post.uri)).toEqual([post.uri]);
  });

  test("getPosts-3: 閲覧者がいいね・リポストした投稿は、そのURIをviewer.likeとviewer.repostに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const viewer = await seed.account("viewer");
    const post = await alice.post("投稿");
    const like = await viewer.like(post);
    const repost = await viewer.repost(post);
    await bob.like(post);
    await bob.repost(post);
    loginAs(viewer.did);

    // act
    const res = await client.call(getPosts, uris(post));

    // assert
    expect(res.posts).toMatchObject([
      { viewer: { like: like.uri, repost: repost.uri } },
    ]);
  });

  test("getPosts-4: 閲覧者のプロフィールにピン留めされた投稿は、viewer.pinnedをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const pinned = await alice.post("ピン留めした投稿");
    const other = await alice.post("ほかの投稿");
    await alice.profile({ pinnedPost: pinned });
    loginAs(alice.did);

    // act
    const res = await client.call(getPosts, uris(pinned, other));

    // assert
    expect(res.posts.map((post) => post.viewer?.pinned)).toEqual([true, false]);
  });

  test("getPosts-5: 投稿のいいね・リポスト・リプライ・引用の数を含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("集計のある投稿");
    const other = await alice.post("集計のない投稿");
    const counts = {
      likeCount: 1,
      repostCount: 2,
      replyCount: 3,
      quoteCount: 4,
    };
    await db.insert(schema.postStats).values({ postUri: post.uri, ...counts });

    // act
    const res = await client.call(getPosts, uris(post, other));

    // assert
    expect(res.posts).toMatchObject([
      counts,
      { likeCount: 0, repostCount: 0, replyCount: 0, quoteCount: 0 },
    ]);
  });

  test("getPosts-6: URIのDIDの代わりにハンドルでも投稿を指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const alicePost = await alice.post("aliceの投稿");
    const bobPost = await bob.post("bobの投稿");

    // act
    const res = await client.call(
      getPosts,
      uris(
        { uri: bobPost.uri.replace(bob.did, bob.handle) },
        { uri: alicePost.uri.replace(alice.did, alice.handle) },
      ),
    );

    // assert
    expect(res.posts.map((post) => post.uri)).toEqual([
      bobPost.uri,
      alicePost.uri,
    ]);
  });

  test("getPosts-7: ハンドルを解決できないURIは、存在しない投稿として扱う", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("投稿");

    // act
    const res = await client.call(
      getPosts,
      uris({ uri: "at://notfound.example/app.bsky.feed.post/notfound" }, post),
    );

    // assert
    expect(res.posts.map((post) => post.uri)).toEqual([post.uri]);
  });

  test("投稿の件数が増えても、DBへのクエリの数は増えない", async ({
    pool,
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const posts = [];
    for (const name of ["alice", "bob", "carol"]) {
      const account = await seed.account(name);
      const post = await account.post("投稿");
      posts.push({ uri: post.uri.replace(account.did, account.handle) });
    }
    const query = vi.spyOn(pool, "query");
    onTestFinished(() => query.mockRestore());

    // act
    await client.call(getPosts, uris(...posts.slice(0, 1)));
    const countForOne = query.mock.calls.length;
    query.mockClear();
    await client.call(getPosts, uris(...posts));

    // assert
    expect(countForOne).toBeGreaterThan(0);
    expect(query).toHaveBeenCalledTimes(countForOne);
  });

  test("threadgate-1: 起点の投稿のビューにthreadgateを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const reply = await alice.reply(root, "リプライ");
    const gate = await alice.threadgate(root, { allow: [] });

    // act
    const res = await client.call(getPosts, uris(root, reply));

    // assert
    expect(res.posts[0]?.threadgate).toEqual({
      uri: gate.uri,
      cid: gate.cid,
      record: {
        $type: "app.bsky.feed.threadgate",
        post: root.uri,
        allow: [],
        createdAt: gate.createdAt.toISOString(),
      },
      lists: [],
    });
    expect(res.posts[1]?.threadgate).toBeUndefined();
  });

  test("threadgate-2: 返信を許されていない閲覧者には、replyDisabledをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const root = await alice.post("ルート");
    const reply = await alice.reply(root, "リプライ");
    const list = await alice.list("リスト");
    await alice.threadgate(root, {
      allow: [
        { $type: "app.bsky.feed.threadgate#mentionRule" },
        { $type: "app.bsky.feed.threadgate#followingRule" },
        { $type: "app.bsky.feed.threadgate#followerRule" },
        { $type: "app.bsky.feed.threadgate#listRule", list: list.uri },
      ],
    });
    loginAs(bob.did);

    // act
    const res = await client.call(getPosts, uris(root, reply));

    // assert
    expect(res.posts.map((post) => post.viewer?.replyDisabled)).toEqual([
      true,
      true,
    ]);
  });

  test("threadgate-3: 起点の投稿者と、メンション・フォロー・フォロワーの規則に合う閲覧者には、replyDisabledをfalseにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const mentioned = await seed.account("mentioned");
    const followed = await seed.account("followed");
    const follower = await seed.account("follower");
    const root = await alice.post("ルート", {
      facets: [
        {
          index: { byteStart: 0, byteEnd: 4 },
          features: [
            { $type: "app.bsky.richtext.facet#mention", did: mentioned.did },
          ],
        },
      ],
    });
    await alice.follow(followed);
    await follower.follow(alice);
    await alice.threadgate(root, {
      allow: [
        { $type: "app.bsky.feed.threadgate#mentionRule" },
        { $type: "app.bsky.feed.threadgate#followingRule" },
        { $type: "app.bsky.feed.threadgate#followerRule" },
      ],
    });

    // act
    const results = [];
    for (const viewer of [alice, mentioned, followed, follower]) {
      loginAs(viewer.did);
      const res = await client.call(getPosts, uris(root));
      results.push(res.posts[0]?.viewer?.replyDisabled);
    }

    // assert
    expect(results).toEqual([false, false, false, false]);
  });

  test("threadgate-4: 規則が無いthreadgateでは、replyDisabledをfalseにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const root = await alice.post("ルート");
    await alice.threadgate(root, {});
    loginAs(bob.did);

    // act
    const res = await client.call(getPosts, uris(root));

    // assert
    expect(res.posts[0]?.viewer?.replyDisabled).toBe(false);
  });

  test("threadgate-5: リストの規則のリストに入っている閲覧者には、replyDisabledをfalseにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const root = await alice.post("ルート");
    const other = await alice.list("入っていないリスト");
    const list = await alice.list("入っているリスト");
    await alice.listItem(list, bob);
    await alice.threadgate(root, {
      allow: [
        { $type: "app.bsky.feed.threadgate#listRule", list: other.uri },
        { $type: "app.bsky.feed.threadgate#listRule", list: list.uri },
      ],
    });
    loginAs(bob.did);

    // act
    const res = await client.call(getPosts, uris(root));

    // assert
    expect(res.posts[0]?.viewer?.replyDisabled).toBe(false);
  });

  test("threadgate-6: リストの規則のリストのうちインデックスしたものを、threadgateのlistsに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const list = await alice.list("リスト");
    await alice.threadgate(root, {
      allow: [
        { $type: "app.bsky.feed.threadgate#listRule", list: list.uri },
        {
          $type: "app.bsky.feed.threadgate#listRule",
          list: "at://did:plc:unknown/app.bsky.graph.list/unknown",
        },
      ],
    });

    // act
    const res = await client.call(getPosts, uris(root));

    // assert
    expect(res.posts[0]?.threadgate?.lists).toEqual([
      {
        $type: "app.bsky.graph.defs#listViewBasic",
        uri: list.uri,
        cid: list.cid,
        name: list.name,
        purpose: "app.bsky.graph.defs#curatelist",
        indexedAt: list.indexedAt.toISOString(),
      },
    ]);
  });

  test("threadgate-7: 返信制限に違反した返信は、すべての閲覧者のreplyDisabledをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const reply = await alice.reply(root, "違反したリプライ");
    await db
      .update(schema.posts)
      .set({ violatesThreadgate: true })
      .where(eq(schema.posts.uri, reply.uri));

    // act
    const res = await client.call(getPosts, uris(reply));

    // assert
    expect(res.posts[0]?.viewer?.replyDisabled).toBe(true);
  });

  test("postgate-1: 引用を禁止した投稿は、投稿者以外の閲覧者のembeddingDisabledをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("投稿");
    await alice.postgate(post, {
      embeddingRules: [{ $type: "app.bsky.feed.postgate#disableRule" }],
    });

    // act
    const results = [];
    for (const viewer of [bob, alice]) {
      loginAs(viewer.did);
      const res = await client.call(getPosts, uris(post));
      results.push(res.posts[0]?.viewer?.embeddingDisabled);
    }

    // assert
    expect(results).toEqual([true, false]);
  });

  test("postgate-2: 引用された側が切り離した引用は、viewDetachedにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const quoted = await alice.post("引用される投稿");
    const detached = await bob.quote(quoted, "切り離された引用");
    const attached = await bob.quote(quoted, "切り離されていない引用");
    await alice.postgate(quoted, { detachedEmbeddings: [detached] });

    // act
    const res = await client.call(getPosts, uris(detached, attached));

    // assert
    expect(res.posts.map((post) => post.embed)).toMatchObject([
      {
        $type: "app.bsky.embed.record#view",
        record: {
          $type: "app.bsky.embed.record#viewDetached",
          uri: quoted.uri,
          detached: true,
        },
      },
      {
        $type: "app.bsky.embed.record#view",
        record: { $type: "app.bsky.embed.record#viewRecord", uri: quoted.uri },
      },
    ]);
  });

  test("postgate-3: 引用禁止に違反した引用は、viewDetachedにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const quoted = await alice.post("引用される投稿");
    const quote = await bob.quote(quoted, "違反した引用");
    await db
      .update(schema.posts)
      .set({ violatesEmbeddingRules: true })
      .where(eq(schema.posts.uri, quote.uri));

    // act
    const res = await client.call(getPosts, uris(quote));

    // assert
    expect(res.posts[0]?.embed).toMatchObject({
      $type: "app.bsky.embed.record#view",
      record: {
        $type: "app.bsky.embed.record#viewDetached",
        uri: quoted.uri,
        detached: true,
      },
    });
  });

  test("embed-1: 画像のギャラリーは、引用に添えたものも含めてgalleryのビューで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const quoted = await alice.post("引用される投稿");
    const gallery = await alice.post("ギャラリー");
    const quote = await alice.quote(quoted, "ギャラリーを添えた引用");
    await db.insert(schema.postEmbedImages).values(
      [gallery, quote].map((post) => ({
        postUri: post.uri,
        cid: fakeCid(),
        position: 0,
        embedType: "gallery" as const,
        alt: "",
      })),
    );

    // act
    const res = await client.call(getPosts, uris(gallery, quote));

    // assert
    const galleryView = {
      $type: "app.bsky.embed.gallery#view",
      items: [{ $type: "app.bsky.embed.gallery#viewImage" }],
    };
    expect(res.posts.map((post) => post.embed)).toMatchObject([
      galleryView,
      {
        $type: "app.bsky.embed.recordWithMedia#view",
        media: galleryView,
      },
    ]);
  });

  test("embed-2: 動画は、再生用のプレイリストとサムネイルをvideo.bsky.appのURLにして返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("動画");
    const cid = fakeCid();
    await db.insert(schema.postEmbedVideos).values({
      postUri: post.uri,
      cid,
      alt: "alt text",
      aspectRatioWidth: 1920,
      aspectRatioHeight: 1080,
      presentation: "gif",
    });

    // act
    const res = await client.call(getPosts, uris(post));

    // assert
    const base = `https://video.bsky.app/watch/${alice.did}/${cid}`;
    expect(res.posts[0]?.embed).toEqual({
      $type: "app.bsky.embed.video#view",
      cid,
      playlist: `${base}/playlist.m3u8`,
      thumbnail: `${base}/thumbnail.jpg`,
      alt: "alt text",
      aspectRatio: { width: 1920, height: 1080 },
      presentation: "gif",
    });
  });

  test("embed-3: 画像は、投稿者が並べた順に返す", async ({ db, seed }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("画像");
    await db.insert(schema.postEmbedImages).values([
      { postUri: post.uri, cid: fakeCid(), position: 1, alt: "2枚目" },
      {
        postUri: post.uri,
        cid: fakeCid(),
        position: 0,
        alt: "1枚目",
        aspectRatioWidth: 1920,
        aspectRatioHeight: 1080,
      },
    ]);

    // act
    const res = await client.call(getPosts, uris(post));

    // assert
    expect(res.posts[0]?.embed).toMatchObject({
      $type: "app.bsky.embed.images#view",
      images: [
        { alt: "1枚目", aspectRatio: { width: 1920, height: 1080 } },
        { alt: "2枚目" },
      ],
    });
  });

  test("embed-4: リンクカードは、URL・タイトル・説明・サムネイルを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("リンクカード");
    const thumbCid = fakeCid();
    const card = {
      uri: "https://example.com/article",
      title: "タイトル",
      description: "説明",
    };
    await db
      .insert(schema.postEmbedExternals)
      .values({ postUri: post.uri, ...card, thumbCid });

    // act
    const res = await client.call(getPosts, uris(post));

    // assert
    expect(res.posts[0]?.embed).toEqual({
      $type: "app.bsky.embed.external#view",
      external: {
        ...card,
        thumb: `https://example.com/img/feed_thumbnail/plain/${alice.did}/${thumbCid}`,
      },
    });
  });

  test("embed-5: 保存しているリストの引用は、listViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const list = await alice.list("リスト");
    const post = await alice.quote(list, "リストの引用");

    // act
    const res = await client.call(getPosts, uris(post));

    // assert
    expect(res.posts[0]?.embed).toMatchObject({
      $type: "app.bsky.embed.record#view",
      record: {
        $type: "app.bsky.graph.defs#listView",
        uri: list.uri,
        name: "リスト",
        creator: { did: alice.did },
      },
    });
  });
});
