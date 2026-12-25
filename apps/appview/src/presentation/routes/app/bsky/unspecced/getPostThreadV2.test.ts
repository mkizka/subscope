import { asAtUriString } from "@atproto/syntax";
import getPostThreadV2 from "@repo/client/app/bsky/unspecced/getPostThreadV2";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.unspecced.getPostThreadV2", () => {
  test("getPostThreadV2-1: 親投稿を負のdepth、アンカー投稿をdepth 0、リプライを正のdepthとして、上から順にthreadに含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const anchor = await alice.reply(root, "アンカー");
    const reply = await alice.reply(anchor, "リプライ");
    const nestedReply = await alice.reply(reply, "リプライへのリプライ");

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

  test("getPostThreadV2-2: aboveがfalseのとき、親投稿を含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const root = await alice.post("ルート");
    const anchor = await alice.reply(root, "アンカー");
    await alice.reply(anchor, "リプライ");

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

  test("getPostThreadV2-3: 存在しない投稿はdepth 0のthreadItemNotFoundとして返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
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

  test("getPostThreadV2-4: アンカー投稿への直接のリプライは、件数に関わらず全て含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const anchor = await alice.post("アンカー");
    const replies = [];
    for (let i = 0; i < 25; i++) {
      replies.push(await bob.reply(anchor, `リプライ${i}`));
    }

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

  test("getPostThreadV2-5: depth 1より深いリプライは、投稿ごとにbranchingFactor件までをsortの順に含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const anchor = await alice.post("アンカー");
    const reply = await bob.reply(anchor, "リプライ");
    const nested1 = await bob.reply(reply, "リプライへのリプライ1");
    const nested2 = await bob.reply(reply, "リプライへのリプライ2");
    await bob.reply(reply, "リプライへのリプライ3");

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
      branchingFactor: 2,
    });

    // assert
    expect(res.thread.slice(2).map(({ uri }) => uri)).toEqual([
      nested1.uri,
      nested2.uri,
    ]);
  });

  test("getPostThreadV2-6: 各threadItemPostのmoreRepliesに、replyCountから含めたリプライ数を引いた数(0未満は0)を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const anchor = await alice.post("アンカー");
    const reply = await bob.reply(anchor, "リプライ1");
    await bob.reply(anchor, "リプライ2");
    await db.insert(schema.postStats).values([
      { postUri: anchor.uri, replyCount: 5 },
      { postUri: reply.uri, replyCount: 3 },
    ]);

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

  test.for([
    { sort: "oldest", expected: [0, 1, 2] },
    { sort: "newest", expected: [2, 1, 0] },
  ])(
    "getPostThreadV2-7: sortがoldest(既定)ならリプライを古い順、newestなら新しい順に並べる ($sort)",
    async ({ sort, expected }, { db, seed }) => {
      // arrange
      const { client } = await setupApiTest(db);
      const alice = await seed.account("alice");
      const bob = await seed.account("bob");
      const anchor = await alice.post("アンカー");
      const replies = [
        await bob.reply(anchor, "リプライ1"),
        await bob.reply(anchor, "リプライ2"),
        await bob.reply(anchor, "リプライ3"),
      ];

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

  test("getPostThreadV2-8: sortがtopならリプライをいいねが多い順に並べ、同数なら新しい順にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const anchor = await alice.post("アンカー");
    const first = await bob.reply(anchor, "リプライ1");
    const second = await bob.reply(anchor, "リプライ2");
    const third = await bob.reply(anchor, "リプライ3");
    await db
      .insert(schema.postStats)
      .values({ postUri: second.uri, likeCount: 1 });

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

  test("getPostThreadV2-9: スレッド主、閲覧者、フォロー中の人のリプライを、この順でsortより先に並べる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const op = await seed.account("op");
    const other = await seed.account("other");
    const followee = await seed.account("followee");
    const viewer = await seed.member("viewer");
    await viewer.follow(followee);
    const anchor = await op.post("アンカー");
    const otherReply = await other.reply(anchor, "他の人");
    const followeeReply = await followee.reply(anchor, "フォロー中の人");
    const viewerReply = await viewer.reply(anchor, "閲覧者");
    const opReply = await op.reply(anchor, "スレッド主");
    loginAs(viewer.did);

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.thread.slice(1).map(({ uri }) => uri)).toEqual([
      opReply.uri,
      viewerReply.uri,
      followeeReply.uri,
      otherReply.uri,
    ]);
  });

  test("getPostThreadV2-10: sortがtopのとき、log(3+いいね数)の大きい順に並べ、スレッド主がいいねしたリプライはその値を1.45倍にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const anchor = await alice.post("アンカー");
    const first = await bob.reply(anchor, "リプライ1");
    const second = await bob.reply(anchor, "リプライ2");
    const third = await bob.reply(anchor, "リプライ3");
    await db.insert(schema.postStats).values([
      { postUri: first.uri, likeCount: 1 },
      { postUri: second.uri, likeCount: 2 },
    ]);
    await alice.like(first);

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

  test("getPostThreadV2-11: スレッド主が隠したリプライは、閲覧者自身のものを除いて含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const op = await seed.account("op");
    const other = await seed.account("other");
    const viewer = await seed.member("viewer");
    const anchor = await op.post("アンカー");
    const visible = await other.reply(anchor, "隠されていない");
    const hidden = await other.reply(anchor, "隠された");
    const hiddenNested = await other.reply(visible, "隠された孫");
    const viewerReply = await viewer.reply(anchor, "隠された閲覧者自身");
    await op.threadgate(anchor, {
      hiddenReplies: [hidden, hiddenNested, viewerReply],
    });
    loginAs(viewer.did);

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

  test("getPostThreadV2-12: アンカー投稿への直接のリプライに含めなかったものがあれば、hasOtherRepliesをtrueにする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const bob = await seed.account("bob");
    const anchor = await alice.post("アンカー");
    const hidden = await bob.reply(anchor, "隠された");
    await alice.threadgate(anchor, { hiddenReplies: [hidden] });

    // act
    const res = await client.call(getPostThreadV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.hasOtherReplies).toBe(true);
  });

  test("getPostThreadV2-13: ルート投稿から、スレッド主の最も古いリプライを順にたどった投稿に、opThreadと連なりでの位置・件数を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const op = await seed.account("op");
    const other = await seed.account("other");
    const root = await op.post("ルート");
    const first = await op.reply(root, "連なり1");
    await op.reply(root, "枝分かれ");
    const otherReply = await other.reply(first, "他の人");
    const second = await op.reply(first, "連なり2");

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

  test("getPostThreadV2-14: opThreadの投稿を、ほかのリプライより先に並べる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const op = await seed.account("op");
    const root = await op.post("ルート");
    const first = await op.reply(root, "連なり1");
    const branch = await op.reply(root, "枝分かれ");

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

  test("getPostThreadV2-15: ハンドルを解決できないURIは、存在しない投稿として扱う", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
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
