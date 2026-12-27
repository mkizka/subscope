import type { Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import type { RecordEvent } from "@atproto/tap";
import type { SupportedCollection } from "@repo/common/utils";
import { test as base } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const cid = fakeCid();

const createEvent = (
  did: Did,
  {
    rkey = "123",
    live = true,
    ...value
  }: {
    $type: SupportedCollection;
    rkey?: string;
    live?: boolean;
    [key: string]: unknown;
  },
) => ({
  id: 1,
  type: "record" as const,
  action: "create" as const,
  did,
  rev: "3aaaaaaaaaaaa",
  collection: value.$type,
  rkey,
  cid,
  record: { createdAt: new Date().toISOString(), ...value },
  live,
});

const deleteEvent = (event: RecordEvent): RecordEvent => ({
  ...event,
  action: "delete",
  record: undefined,
  cid: undefined,
});

const uriOf = ({ did, collection, rkey }: RecordEvent) =>
  AtUri.make(did, collection, rkey).toString();

const quote = (uri: string) => ({
  $type: "app.bsky.embed.record",
  record: { uri, cid },
});

const missingPostUri = "at://did:plc:other/app.bsky.feed.post/missing";

const test = base.extend("embeddingDisabled", async ({ db, seed }) => {
  const { indexCommit } = await setupJobTest(db);
  const alice = await seed.member("alice");
  const bob = await seed.member("bob");
  const post = await alice.post("引用禁止の投稿");
  await indexCommit(
    createEvent(alice.did, {
      $type: "app.bsky.feed.postgate",
      rkey: new AtUri(post.uri).rkey,
      post: post.uri,
      embeddingRules: [{ $type: "app.bsky.feed.postgate#disableRule" }],
    }),
  );
  const quoteEvent = (did: Did, live: boolean) =>
    createEvent(did, {
      $type: "app.bsky.feed.post",
      rkey: "quote",
      live,
      text: "引用",
      embed: quote(post.uri),
    });
  return { indexCommit, alice, bob, quoteEvent };
});

describe("レコードの保存", () => {
  test("投稿を受け取った場合、投稿とフィードの項目を保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const event = createEvent(alice.did, {
      $type: "app.bsky.feed.post",
      text: "本文",
    });

    // act
    await indexCommit(event);

    // assert
    const expected = { uri: uriOf(event), cid, accountDid: alice.did };
    expect(await db.select().from(schema.records)).toMatchObject([
      { ...expected, json: event.record },
    ]);
    expect(await db.select().from(schema.posts)).toMatchObject([
      { ...expected, text: "本文" },
    ]);
    expect(await db.select().from(schema.feedItems)).toMatchObject([
      { ...expected, type: "post", subjectUri: null },
    ]);
  });

  test("投稿の作成日時が0000年の場合、1970年にして保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");

    // act
    await indexCommit(
      createEvent(alice.did, {
        $type: "app.bsky.feed.post",
        text: "本文",
        createdAt: "0000-01-01T00:00:00.000Z",
      }),
    );

    // assert
    const date = new Date(0);
    expect(await db.select().from(schema.posts)).toMatchObject([
      { createdAt: date },
    ]);
    expect(await db.select().from(schema.feedItems)).toMatchObject([
      { sortAt: date },
    ]);
  });

  test("いいねを受け取った場合、いいねを保存する", async ({ db, seed }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const event = createEvent(alice.did, {
      $type: "app.bsky.feed.like",
      subject: { uri: missingPostUri, cid },
    });

    // act
    await indexCommit(event);

    // assert
    expect(await db.select().from(schema.likes)).toMatchObject([
      {
        uri: uriOf(event),
        cid,
        accountDid: alice.did,
        subjectUri: missingPostUri,
      },
    ]);
  });

  test("リポストを受け取った場合、リポストとフィードの項目を保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const event = createEvent(alice.did, {
      $type: "app.bsky.feed.repost",
      subject: { uri: missingPostUri, cid },
    });

    // act
    await indexCommit(event);

    // assert
    const expected = {
      uri: uriOf(event),
      cid,
      accountDid: alice.did,
      subjectUri: missingPostUri,
    };
    expect(await db.select().from(schema.reposts)).toMatchObject([expected]);
    expect(await db.select().from(schema.feedItems)).toMatchObject([
      { ...expected, type: "repost" },
    ]);
  });

  test("フォローを受け取った場合、フォローを保存する", async ({ db, seed }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const event = createEvent(alice.did, {
      $type: "app.bsky.graph.follow",
      subject: bob.did,
    });

    // act
    await indexCommit(event);

    // assert
    expect(await db.select().from(schema.follows)).toMatchObject([
      {
        uri: uriOf(event),
        cid,
        accountDid: alice.did,
        subjectDid: bob.did,
      },
    ]);
  });

  test("プロフィールを受け取った場合、プロフィールを保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const avatarCid = fakeCid();
    const bannerCid = fakeCid();
    const image = (link: string) => ({
      $type: "blob",
      ref: { $link: link },
      mimeType: "image/jpeg",
      size: 1000,
    });
    const event = createEvent(alice.did, {
      $type: "app.bsky.actor.profile",
      rkey: "self",
      displayName: "Alice",
      description: "自己紹介",
      avatar: image(avatarCid),
      banner: image(bannerCid),
    });

    // act
    await indexCommit(event);

    // assert
    expect(await db.select().from(schema.profiles)).toMatchObject([
      {
        uri: uriOf(event),
        cid,
        accountDid: alice.did,
        displayName: "Alice",
        description: "自己紹介",
        avatarCid,
        bannerCid,
      },
    ]);
  });

  test("リストを受け取った場合、リストを保存する", async ({ db, seed }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const event = createEvent(alice.did, {
      $type: "app.bsky.graph.list",
      purpose: "app.bsky.graph.defs#curatelist",
      name: "リスト",
    });

    // act
    await indexCommit(event);

    // assert
    expect(await db.select().from(schema.lists)).toMatchObject([
      {
        uri: uriOf(event),
        accountDid: alice.did,
        purpose: "app.bsky.graph.defs#curatelist",
        name: "リスト",
      },
    ]);
  });

  test("リスト項目を受け取った場合、リスト項目と対象のアカウントを保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const listUri = `at://${alice.did}/app.bsky.graph.list/123`;
    const subjectDid = "did:plc:bob";
    const event = createEvent(alice.did, {
      $type: "app.bsky.graph.listitem",
      list: listUri,
      subject: subjectDid,
    });

    // act
    await indexCommit(event);

    // assert
    expect(await db.select().from(schema.listItems)).toMatchObject([
      { uri: uriOf(event), accountDid: alice.did, listUri, subjectDid },
    ]);
    expect(await db.select().from(schema.accounts)).toContainEqual(
      expect.objectContaining({ did: subjectDid }),
    );
  });

  test("index-4: null文字を含むレコードは保存しない", async ({ db, seed }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");

    // act
    await indexCommit(
      createEvent(alice.did, {
        $type: "app.bsky.feed.post",
        text: "Hello\u0000World",
      }),
    );

    // assert
    expect(await db.select().from(schema.records)).toEqual([]);
  });

  test("index-31: DBに入らない長さや大きさの値を含むレコードは保存しない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");

    // act
    await indexCommit(
      createEvent(alice.did, {
        $type: "app.bsky.feed.post",
        text: "長いURIの引用",
        embed: quote(`${missingPostUri}${"a".repeat(256)}`),
      }),
    );

    // assert
    expect(await db.select().from(schema.records)).toEqual([]);
  });

  test("index-32: 返信先・引用元・いいねやリポストの対象を、DIDではなくハンドルで指すレコードは保存しない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");

    // act
    await indexCommit(
      createEvent(alice.did, {
        $type: "app.bsky.feed.like",
        subject: { uri: "at://bob.test/app.bsky.feed.post/1", cid },
      }),
    );

    // assert
    expect(await db.select().from(schema.records)).toEqual([]);
  });

  test.for([
    {
      name: "引用",
      value: {
        $type: "app.bsky.feed.post" as const,
        text: "引用",
        embed: quote(missingPostUri),
      },
    },
    {
      name: "リポスト",
      value: {
        $type: "app.bsky.feed.repost" as const,
        subject: { uri: missingPostUri, cid },
      },
    },
  ])(
    "$nameの対象の投稿を保存していない場合、取得ジョブを積む",
    async ({ value }, { db, seed }) => {
      // arrange
      const { indexCommit, jobScheduler } = await setupJobTest(db);
      const alice = await seed.member("alice");

      // act
      await indexCommit(createEvent(alice.did, value));

      // assert
      expect(jobScheduler.getFetchRecordJobs()).toContainEqual({
        uri: new AtUri(missingPostUri),
        live: true,
        depth: 0,
      });
    },
  );
});

describe("引用禁止の違反", () => {
  test("index-23: 引用を禁止した投稿への作者以外の引用は、引用禁止の違反として保存する", async ({
    db,
    embeddingDisabled: { indexCommit, alice, bob, quoteEvent },
  }) => {
    // act
    await indexCommit(quoteEvent(bob.did, true));
    await indexCommit(quoteEvent(alice.did, true));

    // assert
    const posts = await db.select().from(schema.posts);
    expect(posts).toContainEqual(
      expect.objectContaining({
        accountDid: bob.did,
        text: "引用",
        violatesEmbeddingRules: true,
      }),
    );
    expect(posts).toContainEqual(
      expect.objectContaining({
        accountDid: alice.did,
        text: "引用",
        violatesEmbeddingRules: false,
      }),
    );
  });

  test("index-24: 引用禁止の違反は、リアルタイムに受け取った投稿でだけ判定する", async ({
    db,
    embeddingDisabled: { indexCommit, bob, quoteEvent },
  }) => {
    // act
    await indexCommit(quoteEvent(bob.did, false));

    // assert
    expect(await db.select().from(schema.posts)).toContainEqual(
      expect.objectContaining({
        accountDid: bob.did,
        violatesEmbeddingRules: false,
      }),
    );
  });
});

describe("投稿の統計の集計ジョブ", () => {
  const did = "did:plc:alice";
  const subject = { uri: missingPostUri, cid };
  const like = createEvent(did, { $type: "app.bsky.feed.like", subject });
  const repost = createEvent(did, { $type: "app.bsky.feed.repost", subject });
  const post = createEvent(did, { $type: "app.bsky.feed.post", text: "本文" });
  const reply = createEvent(did, {
    $type: "app.bsky.feed.post",
    text: "返信",
    reply: { root: subject, parent: subject },
  });
  const quotePost = createEvent(did, {
    $type: "app.bsky.feed.post",
    text: "引用",
    embed: quote(missingPostUri),
  });

  test.for([
    { name: "いいね", event: like, expected: [missingPostUri] },
    { name: "リポスト", event: repost, expected: [missingPostUri] },
    { name: "投稿", event: post, expected: [uriOf(post)] },
    { name: "返信", event: reply, expected: [uriOf(reply), missingPostUri] },
    {
      name: "引用",
      event: quotePost,
      expected: [uriOf(quotePost), missingPostUri],
    },
  ])(
    "$nameを保存した場合、数が変わる投稿の集計ジョブを積む",
    async ({ event, expected }, { db, seed }) => {
      // arrange
      const { indexCommit, jobScheduler } = await setupJobTest(db);
      await seed.member("alice");

      // act
      await indexCommit(event);

      // assert
      expect(jobScheduler.getAggregatePostStatsUris().map(String)).toEqual(
        expected,
      );
    },
  );

  test.for([
    { name: "いいね", event: like, expected: [missingPostUri] },
    { name: "リポスト", event: repost, expected: [missingPostUri] },
    { name: "投稿", event: post, expected: [] },
  ])(
    "$nameを削除した場合、削除した投稿を除いて、数が変わる投稿の集計ジョブを積む",
    async ({ event, expected }, { db, seed }) => {
      // arrange
      const { indexCommit, jobScheduler } = await setupJobTest(db);
      await seed.member("alice");
      await indexCommit(event);
      jobScheduler.clear();

      // act
      await indexCommit(deleteEvent(event));

      // assert
      expect(jobScheduler.getAggregatePostStatsUris().map(String)).toEqual(
        expected,
      );
    },
  );
});
