import { asAtUriString, AtUri } from "@atproto/syntax";
import getPostThreadV2 from "@repo/client/app/bsky/unspecced/getPostThreadV2";
import {
  accountFactory,
  followFactory,
  likeFactory,
  postFactory,
  postStatsFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.unspecced.getPostThreadV2", () => {
  const { ctx } = testSetup;

  const setupAuthor = async () => {
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const createPost = () =>
      postFactory(ctx.db).vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => author })
            .create(),
      });
    const createReply = ({
      parent,
      root,
      index,
    }: {
      parent: { uri: string; cid: string };
      root: { uri: string; cid: string };
      index: number;
    }) => {
      const at = new Date(Date.UTC(2026, 0, 1, 0, 0, index));
      return createPost()
        .use((t) => t.asReplyTo(parent, root))
        .props({ createdAt: () => at, indexedAt: () => at });
    };
    return { author, createPost, createReply };
  };

  const hideReplies = (root: { uri: string }, hidden: { uri: string }[]) => {
    const rootUri = new AtUri(root.uri);
    return recordFactory(ctx.db, "app.bsky.feed.threadgate")
      .vars({ accountDid: () => rootUri.did })
      .props({
        uri: () =>
          AtUri.make(
            rootUri.did,
            "app.bsky.feed.threadgate",
            rootUri.rkey,
          ).toString(),
        json: () => ({
          $type: "app.bsky.feed.threadgate",
          post: root.uri,
          createdAt: new Date().toISOString(),
          hiddenReplies: hidden.map((post) => post.uri),
        }),
      })
      .create();
  };

  const setupThread = async () => {
    const { createPost } = await setupAuthor();
    const root = await createPost().create();
    const anchor = await createPost()
      .use((t) => t.asReplyTo(root))
      .create();
    const reply = await createPost()
      .use((t) => t.asReplyTo(anchor, root))
      .create();
    const nestedReply = await createPost()
      .use((t) => t.asReplyTo(reply, root))
      .create();
    return { root, anchor, reply, nestedReply };
  };

  test("getPostThreadV2-1: 親投稿を負のdepth、アンカー投稿をdepth 0、リプライを正のdepthとして、上から順にthreadに含める", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { root, anchor, reply, nestedReply } = await setupThread();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.thread.map(({ uri, depth }) => ({ uri, depth }))).toEqual([
      { uri: root.uri, depth: -1 },
      { uri: anchor.uri, depth: 0 },
      { uri: reply.uri, depth: 1 },
      { uri: nestedReply.uri, depth: 2 },
    ]);
    expect(res.thread[1]?.value).toMatchObject({
      $type: "app.bsky.unspecced.defs#threadItemPost",
      post: { uri: anchor.uri },
    });
  });

  test("getPostThreadV2-2: aboveがfalseのとき、親投稿を含めない", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { anchor } = await setupThread();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      above: false,
      below: 0,
    });

    // assert
    expect(res.thread.map(({ uri, depth }) => ({ uri, depth }))).toEqual([
      { uri: anchor.uri, depth: 0 },
    ]);
  });

  test("getPostThreadV2-3: 存在しない投稿はdepth 0のthreadItemNotFoundとして返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const anchor = "at://did:plc:notfound/app.bsky.feed.post/notfound";

    // act
    const res = await client.call(getPostThreadV2, { anchor });

    // assert
    expect(res.thread).toEqual([
      {
        uri: anchor,
        depth: 0,
        value: { $type: "app.bsky.unspecced.defs#threadItemNotFound" },
      },
    ]);
  });

  const setupReplies = async (count: number) => {
    const op = await setupAuthor();
    const { createReply } = await setupAuthor();
    const anchor = await op.createPost().create();
    const replies = [];
    for (let i = 0; i < count; i++) {
      replies.push(
        await createReply({ parent: anchor, root: anchor, index: i }).create(),
      );
    }
    const [firstReply] = replies;
    if (!firstReply) throw new Error("count must be 1 or more");
    return { op: op.author, createReply, anchor, firstReply, replies };
  };

  test("getPostThreadV2-4: アンカー投稿への直接のリプライは、件数に関わらず全て含める", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { anchor, replies } = await setupReplies(25);

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      branchingFactor: 1,
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual(
      replies.map(({ uri }) => uri),
    );
  });

  test("getPostThreadV2-5: depth 1より深いリプライは、投稿ごとにbranchingFactor件までをsortの順に含める", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { createReply, anchor, firstReply } = await setupReplies(1);
    const nested = [];
    for (let i = 0; i < 3; i++) {
      nested.push(
        await createReply({
          parent: firstReply,
          root: anchor,
          index: i,
        }).create(),
      );
    }

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      branchingFactor: 2,
    });

    // assert
    expect(res.thread.slice(2).map(({ uri }) => uri)).toEqual(
      nested.slice(0, 2).map(({ uri }) => uri),
    );
  });

  test("getPostThreadV2-6: 各threadItemPostのmoreRepliesに、replyCountから含めたリプライ数を引いた数(0未満は0)を返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { anchor, firstReply } = await setupReplies(2);
    await postStatsFactory(ctx.db)
      .vars({ post: () => Promise.resolve(anchor) })
      .props({ replyCount: () => 5 })
      .create();
    await postStatsFactory(ctx.db)
      .vars({ post: () => Promise.resolve(firstReply) })
      .props({ replyCount: () => 3 })
      .create();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      below: 1,
    });

    // assert
    expect(
      res.thread.map(({ value }) =>
        "moreReplies" in value ? value.moreReplies : undefined,
      ),
    ).toEqual([3, 3, 0]);
  });

  test.each([
    { sort: "oldest", expected: [0, 1, 2] },
    { sort: "newest", expected: [2, 1, 0] },
  ])(
    "getPostThreadV2-7: sortがoldest(既定)ならリプライを古い順、newestなら新しい順に並べる ($sort)",
    async ({ sort, expected }) => {
      // arrange
      const { client } = await setupApiTest();
      const { anchor, replies } = await setupReplies(3);

      // act
      const res = await client.call(getPostThreadV2, {
        anchor: asAtUriString(anchor.uri),
        sort,
      });

      // assert
      expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual(
        expected.map((i) => replies[i]?.uri),
      );
    },
  );

  test("getPostThreadV2-8: sortがtopならリプライをいいねが多い順に並べ、同数なら新しい順にする", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { anchor, replies } = await setupReplies(3);
    const [first, second, third] = replies;
    if (!first || !second || !third) throw new Error("replies must be 3");
    await postStatsFactory(ctx.db)
      .vars({ post: () => Promise.resolve(second) })
      .props({ likeCount: () => 1 })
      .create();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      sort: "top",
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual(
      [second, third, first].map(({ uri }) => uri),
    );
  });

  test("getPostThreadV2-9: スレッド主、閲覧者、フォロー中の人のリプライを、この順でsortより先に並べる", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const op = await setupAuthor();
    const other = await setupAuthor();
    const followee = await setupAuthor();
    const viewer = await setupAuthor();
    const anchor = await op.createPost().create();
    await followFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.graph.follow")
            .vars({ accountDid: () => viewer.author.did })
            .create(),
        followee: () => Promise.resolve(followee.author),
      })
      .create();
    const replies = await Promise.all(
      [other, followee, viewer, op].map((author, index) =>
        author.createReply({ parent: anchor, root: anchor, index }).create(),
      ),
    );
    loginAs(viewer.author.did);

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual(
      replies.map(({ uri }) => uri).reverse(),
    );
  });

  test("getPostThreadV2-10: sortがtopのとき、log(3+いいね数)の大きい順に並べ、スレッド主がいいねしたリプライはその値を1.45倍にする", async () => {
    // arrange
    const { client } = await setupApiTest();
    const { op, anchor, replies } = await setupReplies(3);
    const [first, second, third] = replies;
    if (!first || !second || !third) throw new Error("replies must be 3");
    await postStatsFactory(ctx.db)
      .vars({ post: () => Promise.resolve(first) })
      .props({ likeCount: () => 1 })
      .create();
    await postStatsFactory(ctx.db)
      .vars({ post: () => Promise.resolve(second) })
      .props({ likeCount: () => 2 })
      .create();
    await likeFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.like")
            .vars({ account: () => op })
            .create(),
        subject: () => first,
      })
      .create();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      sort: "top",
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual(
      [first, second, third].map(({ uri }) => uri),
    );
  });

  test("getPostThreadV2-11: スレッド主が隠したリプライは、閲覧者自身のものを除いて含めない", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const op = await setupAuthor();
    const other = await setupAuthor();
    const viewer = await setupAuthor();
    const anchor = await op.createPost().create();
    const visible = await other
      .createReply({ parent: anchor, root: anchor, index: 0 })
      .create();
    const hidden = await other
      .createReply({ parent: anchor, root: anchor, index: 1 })
      .create();
    const hiddenNested = await other
      .createReply({ parent: visible, root: anchor, index: 2 })
      .create();
    const viewerReply = await viewer
      .createReply({ parent: anchor, root: anchor, index: 3 })
      .create();
    await hideReplies(anchor, [hidden, hiddenNested, viewerReply]);
    loginAs(viewer.author.did);

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual([
      viewerReply.uri,
      visible.uri,
    ]);
  });

  test("getPostThreadV2-12: アンカー投稿への直接のリプライに含めなかったものがあれば、hasOtherRepliesをtrueにする", async () => {
    // arrange
    const { client } = await setupApiTest();
    const op = await setupAuthor();
    const other = await setupAuthor();
    const anchor = await op.createPost().create();
    const hidden = await other
      .createReply({ parent: anchor, root: anchor, index: 0 })
      .create();
    await hideReplies(anchor, [hidden]);

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.hasOtherReplies).toBe(true);
  });

  test("getPostThreadV2-13: ルート投稿から、スレッド主の最も古いリプライを順にたどった投稿に、opThreadと連なりでの位置・件数を返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const op = await setupAuthor();
    const other = await setupAuthor();
    const root = await op.createPost().create();
    const first = await op
      .createReply({ parent: root, root, index: 0 })
      .create();
    await op.createReply({ parent: root, root, index: 1 }).create();
    const otherReply = await other
      .createReply({ parent: first, root, index: 2 })
      .create();
    const second = await op
      .createReply({ parent: first, root, index: 3 })
      .create();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(first.uri),
    });

    // assert
    const inOpThread = (index: number) => ({
      opThread: true,
      opThreadPostIndex: index,
      opThreadPostCount: 3,
    });
    expect(res.thread).toMatchObject([
      { uri: root.uri, value: inOpThread(1) },
      { uri: first.uri, value: inOpThread(2) },
      { uri: second.uri, value: inOpThread(3) },
      { uri: otherReply.uri, value: { opThread: false } },
    ]);
    expect(res.thread[3]?.value).not.toHaveProperty("opThreadPostIndex");
  });

  test("getPostThreadV2-14: opThreadの投稿を、ほかのリプライより先に並べる", async () => {
    // arrange
    const { client } = await setupApiTest();
    const op = await setupAuthor();
    const root = await op.createPost().create();
    const first = await op
      .createReply({ parent: root, root, index: 0 })
      .create();
    const branch = await op
      .createReply({ parent: root, root, index: 1 })
      .create();

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(root.uri),
      sort: "newest",
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual([
      first.uri,
      branch.uri,
    ]);
  });

  test("getPostThreadV2-15: ハンドルを解決できないURIは、存在しない投稿として扱う", async () => {
    // arrange
    const { client } = await setupApiTest();
    const anchor = "at://notfound.example/app.bsky.feed.post/notfound";

    // act
    const res = await client.call(getPostThreadV2, { anchor });

    // assert
    expect(res.thread).toEqual([
      {
        uri: anchor,
        depth: 0,
        value: { $type: "app.bsky.unspecced.defs#threadItemNotFound" },
      },
    ]);
  });
});
