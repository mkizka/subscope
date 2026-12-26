import type { Did } from "@atproto/did";
import type { LexValue } from "@atproto/lex";
import { AtUri } from "@atproto/syntax";
import type { RecordEvent } from "@atproto/tap";
import { test } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const cid = fakeCid();

const postEvent = (
  did: Did,
  {
    rkey = "123",
    live = true,
    ...value
  }: { rkey?: string; live?: boolean; [key: string]: LexValue | undefined },
): RecordEvent => ({
  id: 1,
  type: "record",
  action: "create",
  did,
  rev: "3aaaaaaaaaaaa",
  collection: "app.bsky.feed.post",
  rkey,
  cid,
  record: {
    $type: "app.bsky.feed.post",
    text: "本文",
    createdAt: new Date().toISOString(),
    ...value,
  },
  live,
});

const replyTo = ({ uri, cid }: { uri: string; cid: string }) => ({
  root: { uri, cid },
  parent: { uri, cid },
});

const postUri = (did: Did, rkey: string) =>
  AtUri.make(did, "app.bsky.feed.post", rkey).toString();

const withQuote = (uri: string, media: LexValue) => ({
  $type: "app.bsky.embed.recordWithMedia",
  record: { $type: "app.bsky.embed.record", record: { uri, cid } },
  media,
});

describe("返信制限の違反", () => {
  type Relation = "mention" | "following" | "follower" | "list";

  test.for<{
    name: string;
    allow: Relation[];
    relation?: Relation;
    violates: boolean;
  }>([
    { name: "誰も返信できない", allow: [], violates: true },
    { name: "フォローしていない人", allow: ["following"], violates: true },
    {
      name: "フォローしている人",
      allow: ["following"],
      relation: "following",
      violates: false,
    },
    {
      name: "フォロワー",
      allow: ["follower"],
      relation: "follower",
      violates: false,
    },
    {
      name: "メンションした人",
      allow: ["mention"],
      relation: "mention",
      violates: false,
    },
    { name: "リストの人", allow: ["list"], relation: "list", violates: false },
  ])(
    "index-26: スレッドの起点の投稿の返信制限で許されていない返信は、返信制限の違反として保存する($name)",
    async ({ allow, relation, violates }, { db, seed }) => {
      // arrange
      const { indexCommit } = await setupJobTest(db);
      const alice = await seed.member("alice");
      const bob = await seed.account("bob");
      const list = await alice.list("リスト");
      const post = await alice.post("@bob.test");
      if (relation === "following") await alice.follow(bob);
      if (relation === "follower") await bob.follow(alice);
      if (relation === "list") await alice.listItem(list, bob);
      if (relation === "mention") {
        const mention = {
          index: { byteStart: 0, byteEnd: 9 },
          features: [
            { $type: "app.bsky.richtext.facet#mention", did: bob.did },
          ],
        };
        await db
          .update(schema.records)
          .set({
            json: {
              $type: "app.bsky.feed.post",
              text: "@bob.test",
              facets: [mention],
              createdAt: post.createdAt.toISOString(),
            },
          })
          .where(eq(schema.records.uri, post.uri));
      }
      await alice.threadgate(post, {
        allow: allow.map((rule) =>
          rule === "list"
            ? { $type: "app.bsky.feed.threadgate#listRule", list: list.uri }
            : { $type: `app.bsky.feed.threadgate#${rule}Rule` },
        ),
      });

      // act
      await indexCommit(postEvent(bob.did, { reply: replyTo(post) }));

      // assert
      const replies = await db
        .select()
        .from(schema.posts)
        .where(eq(schema.posts.accountDid, bob.did));
      expect(replies).toMatchObject([{ violatesThreadgate: violates }]);
    },
  );

  test("index-27: 返信制限の違反は、リアルタイムに受け取った投稿でだけ判定する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.member("bob");
    const post = await alice.post("本文");
    await alice.threadgate(post, { allow: [] });

    // act
    await indexCommit(
      postEvent(bob.did, { reply: replyTo(post), live: false }),
    );

    // assert
    const replies = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.accountDid, bob.did));
    expect(replies).toMatchObject([{ violatesThreadgate: false }]);
  });

  test("notify-11: 返信制限に違反した返信では reply の通知を作らない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit } = await setupJobTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const post = await alice.post("本文");
    await alice.threadgate(post, { allow: [] });

    // act
    await indexCommit(postEvent(bob.did, { reply: replyTo(post) }));

    // assert
    expect(await db.select().from(schema.notifications)).toEqual([]);
  });
});

test("index-15: 投稿のgallery埋め込みの画像を、images埋め込みと区別して保存する", async ({
  db,
  seed,
}) => {
  // arrange
  const { indexCommit } = await setupJobTest(db);
  const alice = await seed.member("alice");
  const imageCid = fakeCid();
  const gallery = {
    $type: "app.bsky.embed.gallery",
    items: [
      {
        $type: "app.bsky.embed.gallery#image",
        image: {
          $type: "blob",
          ref: { $link: imageCid },
          mimeType: "image/jpeg",
          size: 1000,
        },
        alt: "alt",
        aspectRatio: { width: 4, height: 3 },
      },
    ],
  };
  const uri = postUri(alice.did, "1");
  const quotingUri = postUri(alice.did, "2");

  // act
  await indexCommit(postEvent(alice.did, { rkey: "1", embed: gallery }));
  await indexCommit(
    postEvent(alice.did, { rkey: "2", embed: withQuote(uri, gallery) }),
  );

  // assert
  const images = await db
    .select()
    .from(schema.postEmbedImages)
    .orderBy(schema.postEmbedImages.postUri);
  const expected = {
    cid: imageCid,
    position: 0,
    embedType: "gallery",
    alt: "alt",
    aspectRatioWidth: 4,
    aspectRatioHeight: 3,
  };
  expect(images).toEqual([
    { ...expected, postUri: uri },
    { ...expected, postUri: quotingUri },
  ]);
});

test("index-16: 投稿のvideo埋め込みのメタデータを保存する", async ({
  db,
  seed,
}) => {
  // arrange
  const { indexCommit } = await setupJobTest(db);
  const alice = await seed.member("alice");
  const videoCid = fakeCid();
  const video = {
    $type: "app.bsky.embed.video",
    video: {
      $type: "blob",
      ref: { $link: videoCid },
      mimeType: "video/mp4",
      size: 1000,
    },
    alt: "alt",
    aspectRatio: { width: 16, height: 9 },
    presentation: "gif",
  };
  const uri = postUri(alice.did, "1");
  const quotingUri = postUri(alice.did, "2");

  // act
  await indexCommit(postEvent(alice.did, { rkey: "1", embed: video }));
  await indexCommit(
    postEvent(alice.did, { rkey: "2", embed: withQuote(uri, video) }),
  );

  // assert
  const videos = await db
    .select()
    .from(schema.postEmbedVideos)
    .orderBy(schema.postEmbedVideos.postUri);
  const expected = {
    cid: videoCid,
    alt: "alt",
    aspectRatioWidth: 16,
    aspectRatioHeight: 9,
    presentation: "gif",
  };
  expect(videos).toEqual([
    { ...expected, postUri: uri },
    { ...expected, postUri: quotingUri },
  ]);
});
