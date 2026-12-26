import type { Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import type { SupportedCollection } from "@repo/common/utils";
import { test as base } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq, sql } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const createEvent = (
  did: Did,
  {
    rkey = "1",
    ...value
  }: { $type: SupportedCollection; rkey?: string; [key: string]: unknown },
) => ({
  id: 1,
  type: "record" as const,
  action: "create" as const,
  did,
  rev: "3aaaaaaaaaaaa",
  collection: value.$type,
  rkey,
  cid: fakeCid(),
  record: { createdAt: new Date().toISOString(), ...value },
  live: true,
});

const uriOf = (
  did: Did,
  {
    collection,
    rkey = "1",
  }: { collection: SupportedCollection; rkey?: string },
) => AtUri.make(did, collection, rkey).toString();

const postRefOf = (did: Did) => ({
  uri: uriOf(did, { collection: "app.bsky.feed.post" }),
  cid: fakeCid(),
});

const post = { $type: "app.bsky.feed.post" as const, text: "本文" };
const replyTo = (did: Did) => ({
  ...post,
  reply: { parent: postRefOf(did), root: postRefOf(did) },
});
const repostOf = (did: Did) => ({
  $type: "app.bsky.feed.repost" as const,
  subject: postRefOf(did),
});
const likeOf = (did: Did) => ({
  $type: "app.bsky.feed.like" as const,
  subject: postRefOf(did),
});
const followOf = (subject: Did) => ({
  $type: "app.bsky.graph.follow" as const,
  subject,
});
const listItemOf = (subject: Did) => ({
  $type: "app.bsky.graph.listitem" as const,
  subject,
  list: "at://did:plc:alice/app.bsky.graph.list/1",
});
const profile = (displayName: string) => ({
  $type: "app.bsky.actor.profile" as const,
  rkey: "self",
  displayName,
});

const test = base
  .extend("jobTest", ({ db }) => setupJobTest(db))
  .extend("findRecordUris", ({ db }) => async () => {
    const rows = await db
      .select({ uri: schema.records.uri })
      .from(schema.records);
    return rows.map(({ uri }) => uri).sort();
  });

describe("レコードの作成・更新・削除", () => {
  test("index-1: 作成・更新されたレコードを保存する", async ({
    db,
    seed,
    jobTest: { indexCommit },
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const findProfiles = () => db.select().from(schema.profiles);

    // act
    await indexCommit(createEvent(alice.did, profile("Alice")));
    const created = await findProfiles();
    await indexCommit({
      ...createEvent(alice.did, profile("Renamed")),
      action: "update",
    });
    const updated = await findProfiles();

    // assert
    expect(created).toMatchObject([{ displayName: "Alice" }]);
    expect(updated).toMatchObject([{ displayName: "Renamed" }]);
  });

  test("index-2: 削除されたレコードを削除する", async ({
    db,
    seed,
    jobTest: { indexCommit },
    findRecordUris,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const { uri } = await alice.post("削除する投稿");
    const kept = await alice.post("残す投稿");

    // act
    await indexCommit({
      ...createEvent(alice.did, { ...post, rkey: new AtUri(uri).rkey }),
      action: "delete",
      record: undefined,
      cid: undefined,
    });

    // assert
    expect(await findRecordUris()).toEqual([kept.uri]);
    expect(await db.select().from(schema.posts)).toMatchObject([
      { uri: kept.uri },
    ]);
  });

  test("index-3: スキーマに合わないレコードは保存しない", async ({
    seed,
    jobTest: { indexCommit },
    findRecordUris,
  }) => {
    // arrange
    const alice = await seed.member("alice");

    // act
    await indexCommit(createEvent(alice.did, { ...post, text: undefined }));

    // assert
    expect(await findRecordUris()).toEqual([]);
  });
});

describe("保存する範囲", () => {
  test("index-28: メンバー以外のレコードは、宛先にメンバーがいるものだけ保存する", async ({
    seed,
    jobTest: { indexCommit },
    findRecordUris,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");

    // act
    for (const [rkey, { did }] of Object.entries({ alice, carol })) {
      await indexCommit(createEvent(bob.did, { ...replyTo(did), rkey }));
      await indexCommit(createEvent(bob.did, { ...repostOf(did), rkey }));
      await indexCommit(createEvent(bob.did, { ...followOf(did), rkey }));
    }
    await indexCommit(createEvent(bob.did, profile("Bob")));

    // assert
    expect(await findRecordUris()).toEqual([
      uriOf(bob.did, { collection: "app.bsky.feed.post", rkey: "alice" }),
      uriOf(bob.did, { collection: "app.bsky.feed.repost", rkey: "alice" }),
      uriOf(bob.did, { collection: "app.bsky.graph.follow", rkey: "alice" }),
    ]);
  });

  test("index-29: 投稿・リポスト・フォロー・プロフィール・プロフィールのリンクは、書いた人のフォロワーも宛先に含める", async ({
    seed,
    jobTest: { indexCommit },
    findRecordUris,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const { uri: followUri } = await alice.follow(bob);

    // act
    await indexCommit(createEvent(bob.did, post));
    await indexCommit(createEvent(bob.did, repostOf(carol.did)));
    await indexCommit(createEvent(bob.did, followOf(carol.did)));
    await indexCommit(createEvent(bob.did, profile("Bob")));
    await indexCommit(
      createEvent(bob.did, {
        $type: "app.bsky.actor.link",
        url: "https://example.com",
      }),
    );
    await indexCommit(createEvent(bob.did, likeOf(carol.did)));
    await indexCommit(
      createEvent(bob.did, {
        $type: "app.bsky.graph.list",
        name: "リスト",
        purpose: "app.bsky.graph.defs#curatelist",
      }),
    );
    await indexCommit(createEvent(bob.did, listItemOf(carol.did)));
    await indexCommit(
      createEvent(bob.did, {
        $type: "app.bsky.feed.generator",
        did: "did:web:example.com",
        displayName: "フィード",
      }),
    );

    // assert
    expect(await findRecordUris()).toEqual(
      [
        followUri,
        uriOf(bob.did, { collection: "app.bsky.actor.link" }),
        uriOf(bob.did, { collection: "app.bsky.actor.profile", rkey: "self" }),
        uriOf(bob.did, { collection: "app.bsky.feed.post" }),
        uriOf(bob.did, { collection: "app.bsky.feed.repost" }),
        uriOf(bob.did, { collection: "app.bsky.graph.follow" }),
      ].sort(),
    );
  });

  test("index-11: いいねは、いいねした人かいいねされた投稿の作者がメンバーのものだけ保存する", async ({
    db,
    seed,
    jobTest: { indexCommit },
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");

    // act
    await indexCommit(createEvent(alice.did, likeOf(bob.did)));
    await indexCommit(createEvent(bob.did, likeOf(alice.did)));
    await indexCommit(createEvent(carol.did, likeOf(bob.did)));

    // assert
    expect(
      await db.select().from(schema.likes).orderBy(schema.likes.accountDid),
    ).toMatchObject([{ accountDid: alice.did }, { accountDid: bob.did }]);
  });

  test("index-30: メンバー以外のプロフィールは、保存済みなら更新を保存する", async ({
    db,
    seed,
    jobTest: { indexCommit },
  }) => {
    // arrange
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const { uri } = await bob.profile({ displayName: "Bob" });

    // act
    await indexCommit({
      ...createEvent(bob.did, {
        ...profile("Renamed"),
        rkey: new AtUri(uri).rkey,
      }),
      action: "update",
    });
    await indexCommit({
      ...createEvent(carol.did, profile("Carol")),
      action: "update",
    });

    // assert
    expect(await db.select().from(schema.profiles)).toMatchObject([
      { accountDid: bob.did, displayName: "Renamed" },
    ]);
  });

  test("index-9: threadgateとpostgateは、同じアカウントの同じrkeyの投稿に付くものだけ保存する", async ({
    seed,
    jobTest: { indexCommit },
    findRecordUris,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.member("bob");
    const { uri } = await alice.post("本文");
    const { rkey } = new AtUri(uri);
    const collections = [
      "app.bsky.feed.postgate",
      "app.bsky.feed.threadgate",
    ] as const;

    // act
    for (const $type of collections) {
      const gate = { $type, post: uri };
      await indexCommit(createEvent(alice.did, { ...gate, rkey }));
      await indexCommit(createEvent(alice.did, { ...gate, rkey: "other" }));
      await indexCommit(createEvent(bob.did, { ...gate, rkey }));
    }

    // assert
    expect(await findRecordUris()).toEqual([
      uri,
      ...collections.map((collection) =>
        uriOf(alice.did, { collection, rkey }),
      ),
    ]);
  });

  test("index-25: threadgateとpostgateは、対象の投稿を保存済みのときだけ保存する", async ({
    seed,
    jobTest: { indexCommit },
    findRecordUris,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const { uri } = postRefOf(alice.did);

    // act
    await indexCommit(
      createEvent(alice.did, { $type: "app.bsky.feed.threadgate", post: uri }),
    );
    await indexCommit(
      createEvent(alice.did, { $type: "app.bsky.feed.postgate", post: uri }),
    );

    // assert
    expect(await findRecordUris()).toEqual([]);
  });
});

describe("アカウント", () => {
  test("index-10: 保存済みのアカウントは、ハンドルと状態が変わらなければ更新しない", async ({
    db,
    seed,
    jobTest: { indexCommit },
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const findRowVersion = () =>
      db
        .select({ xmin: sql<string>`xmin::text` })
        .from(schema.accounts)
        .where(eq(schema.accounts.did, bob.did));
    const before = await findRowVersion();

    // act
    await indexCommit(createEvent(alice.did, followOf(bob.did)));

    // assert
    expect(await db.select().from(schema.follows)).toHaveLength(1);
    expect(await findRowVersion()).toEqual(before);
  });

  test("index-17: フォローとリスト項目の相手のプロフィールとハンドルは、メンバーの分だけ取る", async ({
    db,
    seed,
    jobTest: { indexCommit, jobScheduler },
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    await alice.profile({ displayName: "Alice" });
    await bob.profile({ displayName: "Bob" });
    await alice.follow(bob);
    const followed = "did:plc:followed";
    const listed = "did:plc:listed";
    const followedByBob = "did:plc:followedbybob";

    // act
    await indexCommit(createEvent(alice.did, followOf(followed)));
    await indexCommit(createEvent(alice.did, listItemOf(listed)));
    await indexCommit(createEvent(bob.did, followOf(followedByBob)));

    // assert
    const accounts = await db.select().from(schema.accounts);
    expect(accounts.map(({ did }) => did)).toEqual(
      expect.arrayContaining([followed, listed, followedByBob]),
    );
    expect(jobScheduler.getResolveDidJobs().map(({ did }) => did)).toEqual([
      followed,
      listed,
    ]);
    expect(
      jobScheduler.getFetchRecordJobs().map(({ uri }) => uri.toString()),
    ).toEqual([
      uriOf(followed, { collection: "app.bsky.actor.profile", rkey: "self" }),
      uriOf(listed, { collection: "app.bsky.actor.profile", rkey: "self" }),
    ]);
  });
});
