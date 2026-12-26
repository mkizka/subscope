import type { Did } from "@atproto/did";
import type { JsonValue } from "@atproto/lex";
import { AtUri, toDatetimeString } from "@atproto/syntax";
import type { SupportedCollection } from "@repo/common/utils";
import { test as base } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

type StrongRef = { uri: string; cid: string };

type EventParams = {
  did: Did;
  record: { $type: SupportedCollection; [key: string]: JsonValue | undefined };
  rkey?: string;
};

const HOUR_MS = 60 * 60 * 1000;

const tapEvent = ({
  did,
  record,
  rkey = "1",
  live = true,
}: EventParams & { live?: boolean }) => ({
  id: 1,
  type: "record" as const,
  action: "create" as const,
  did,
  rev: "3aaaaaaaaaaaa",
  collection: record.$type,
  rkey,
  cid: fakeCid(),
  record,
  live,
});

const jetstreamEvent = ({
  did,
  record,
  rkey = "1",
  time,
}: EventParams & { time: Date }) => ({
  kind: "commit" as const,
  did,
  seq: 1,
  time: toDatetimeString(time),
  commit: {
    operation: "create" as const,
    collection: record.$type,
    rkey,
    rev: "3aaaaaaaaaaaa",
    cid: fakeCid(),
    record,
  },
});

const strongRef = ({ uri, cid }: StrongRef) => ({ uri, cid });

const like = (subject: StrongRef, createdAt = new Date()) => ({
  $type: "app.bsky.feed.like" as const,
  subject: strongRef(subject),
  createdAt: createdAt.toISOString(),
});

const post = ({
  parent,
  quoted,
  mentionedDid,
}: {
  parent?: StrongRef;
  quoted?: StrongRef;
  mentionedDid?: Did;
}) => ({
  $type: "app.bsky.feed.post" as const,
  text: "@",
  ...(parent && {
    reply: { root: strongRef(parent), parent: strongRef(parent) },
  }),
  ...(quoted && {
    embed: { $type: "app.bsky.embed.record", record: strongRef(quoted) },
  }),
  ...(mentionedDid && {
    facets: [
      {
        index: { byteStart: 0, byteEnd: 1 },
        features: [
          { $type: "app.bsky.richtext.facet#mention", did: mentionedDid },
        ],
      },
    ],
  }),
  createdAt: new Date().toISOString(),
});

describe("通知の生成", () => {
  const test = base
    .extend("jobTest", ({ db }) => setupJobTest(db))
    .extend(
      "findNotifications",
      ({ db }) =>
        () =>
          db
            .select()
            .from(schema.notifications)
            .orderBy(schema.notifications.recipientDid),
    );

  test("notify-1: 通知はメンバー宛てにだけ作る", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const subject = await bob.post("メンバーではない人の投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({ did: alice.did, record: like(subject) }),
    );

    // assert
    expect(await findNotifications()).toEqual([]);
  });

  test("notify-2: 自分自身の操作では通知を作らない", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const subject = await alice.post("自分の投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({ did: alice.did, record: like(subject) }),
    );

    // assert
    expect(await findNotifications()).toEqual([]);
  });

  test("notify-3: いいねされた投稿の作者に like の通知を作る", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const subject = await alice.post("投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({ did: bob.did, record: like(subject) }),
    );

    // assert
    expect(await findNotifications()).toMatchObject([
      {
        recordUri: `at://${bob.did}/app.bsky.feed.like/1`,
        recipientDid: alice.did,
        authorDid: bob.did,
        reason: "like",
        reasonSubject: subject.uri,
      },
    ]);
  });

  test("notify-4: リポストされた投稿の作者に repost の通知を作る", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const subject = await alice.post("投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({
        did: bob.did,
        record: { ...like(subject), $type: "app.bsky.feed.repost" },
      }),
    );

    // assert
    expect(await findNotifications()).toMatchObject([
      {
        recordUri: `at://${bob.did}/app.bsky.feed.repost/1`,
        recipientDid: alice.did,
        authorDid: bob.did,
        reason: "repost",
        reasonSubject: subject.uri,
      },
    ]);
  });

  test("notify-5: フォローされたアカウントに follow の通知を作る", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");

    // act
    await jobTest.indexCommit(
      tapEvent({
        did: bob.did,
        record: {
          $type: "app.bsky.graph.follow",
          subject: alice.did,
          createdAt: new Date().toISOString(),
        },
      }),
    );

    // assert
    expect(await findNotifications()).toMatchObject([
      {
        recordUri: `at://${bob.did}/app.bsky.graph.follow/1`,
        recipientDid: alice.did,
        authorDid: bob.did,
        reason: "follow",
        reasonSubject: null,
      },
    ]);
  });

  test("notify-6: リプライの親投稿から4つ上までの投稿の作者に reply の通知を作る", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const member1 = await seed.member("member1");
    const member2 = await seed.member("member2");
    const member3 = await seed.member("member3");
    const member4 = await seed.member("member4");
    const member5 = await seed.member("member5");
    const bob = await seed.account("bob");
    const post1 = await member1.post("起点");
    const post2 = await member2.reply(post1, "返信");
    const post3 = await member3.reply(post2, "返信");
    const post4 = await member4.reply(post3, "返信");
    const post5 = await member5.reply(post4, "返信");

    // act
    await jobTest.indexCommit(
      tapEvent({ did: bob.did, record: post({ parent: post5 }) }),
    );

    // assert
    expect(await findNotifications()).toMatchObject(
      [post2, post3, post4, post5].map(({ accountDid, uri }) => ({
        recipientDid: accountDid,
        reason: "reply",
        reasonSubject: uri,
      })),
    );
  });

  test("notify-7: 引用された投稿の作者に quote の、メンションされたアカウントに mention の通知を作る", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.member("bob");
    const carol = await seed.account("carol");
    const quoted = await alice.post("引用される投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({
        did: carol.did,
        record: post({ quoted, mentionedDid: bob.did }),
      }),
    );

    // assert
    expect(await findNotifications()).toMatchObject([
      { recipientDid: alice.did, reason: "quote", reasonSubject: quoted.uri },
      { recipientDid: bob.did, reason: "mention", reasonSubject: null },
    ]);
  });

  test("notify-8: 1つの投稿から同じ相手への通知は mention、quote、reply の優先順で1件にする", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.member("bob");
    const carol = await seed.account("carol");
    const alicePost = await alice.post("投稿");
    const bobPost = await bob.post("投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({
        did: carol.did,
        rkey: "1",
        record: post({
          parent: alicePost,
          quoted: alicePost,
          mentionedDid: alice.did,
        }),
      }),
    );
    await jobTest.indexCommit(
      tapEvent({
        did: carol.did,
        rkey: "2",
        record: post({ parent: bobPost, quoted: bobPost }),
      }),
    );

    // assert
    expect(await findNotifications()).toMatchObject([
      { recipientDid: alice.did, reason: "mention" },
      { recipientDid: bob.did, reason: "quote" },
    ]);
  });

  test("notify-9: 通知はリアルタイムに受け取ったレコードでだけ作り、バックフィルや取得しに行ったレコードでは作らない", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const subject = await alice.post("投稿");

    // act
    await jobTest.indexCommit(
      tapEvent({ did: bob.did, record: like(subject), live: false }),
    );

    // assert
    expect(await findNotifications()).toEqual([]);
  });

  test("notify-10: 引用禁止に違反した引用では quote の通知を作らない", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const quoted = await alice.post("引用禁止の投稿");
    await jobTest.indexCommit(
      tapEvent({
        did: alice.did,
        rkey: new AtUri(quoted.uri).rkey,
        record: {
          $type: "app.bsky.feed.postgate",
          post: quoted.uri,
          embeddingRules: [{ $type: "app.bsky.feed.postgate#disableRule" }],
          createdAt: new Date().toISOString(),
        },
      }),
    );

    // act
    await jobTest.indexCommit(
      tapEvent({ did: bob.did, record: post({ quoted }) }),
    );

    // assert
    expect(await findNotifications()).toEqual([]);
  });

  test("notify-12: 受け取った時刻より2日以上前に作られたレコードでは通知を作らない", async ({
    seed,
    jobTest,
    findNotifications,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const subject = await alice.post("投稿");
    const time = new Date(Date.now() - 24 * HOUR_MS);
    const hoursBefore = (hours: number) =>
      new Date(time.getTime() - hours * HOUR_MS);

    // act
    await jobTest.indexJetstreamCommit(
      jetstreamEvent({
        did: bob.did,
        record: like(subject, hoursBefore(49)),
        time,
      }),
    );
    await jobTest.indexJetstreamCommit(
      jetstreamEvent({
        did: carol.did,
        record: like(subject, hoursBefore(47)),
        time,
      }),
    );

    // assert
    expect(await findNotifications()).toMatchObject([
      { recipientDid: alice.did, authorDid: carol.did, reason: "like" },
    ]);
  });
});
