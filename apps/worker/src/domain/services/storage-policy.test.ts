import { AtUri } from "@atproto/syntax";
import { fakeCid } from "@repo/common-dev/fake";
import { describe, expect, test } from "vitest";

import { Follow } from "../follow.js";
import { Like } from "../like.js";
import { ListItem } from "../list-item.js";
import type { MemberRelation } from "../member-relation.js";
import { Origin } from "../origin.js";
import { Post } from "../post.js";
import { Profile } from "../profile.js";
import { recordFactory } from "../record.factory.js";
import { Repost } from "../repost.js";
import { storagePolicy } from "./storage-policy.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const author = "did:plc:author";
const subject = "did:plc:subject";
const indexedAt = new Date("2026-01-31T00:00:00.000Z");

const live = Origin.live();
const backfill = Origin.backfill();
const fetched = Origin.fromFetchJob({ live: true, depth: 0 });

const other: MemberRelation = {
  isMember: false,
  isFollowedByMember: false,
  addressesMember: false,
};
const member = { ...other, isMember: true };
const tracked = { ...other, isFollowedByMember: true };
const addressing = { ...other, addressesMember: true };

const uriOf = (collection: `${string}.${string}.${string}`, rkey = "1") =>
  AtUri.make(subject, collection, rkey).toString();
const refOf = (uri: string) => ({ uri, cid: fakeCid() });

const recordOf = (collection: `${string}.${string}.${string}`, json: object) =>
  recordFactory({
    uri: AtUri.make(author, collection, "1").toString(),
    json: {
      $type: collection,
      createdAt: indexedAt.toISOString(),
      ...json,
    },
    indexedAt,
  });

const postOf = (json: object = {}) =>
  Post.fromRecord(recordOf("app.bsky.feed.post", { text: "", ...json }));
const quoteOf = (uri: string) =>
  postOf({ embed: { $type: "app.bsky.embed.record", record: refOf(uri) } });
const likeOf = (uri: string, ageMs = 0) =>
  Like.fromRecord(
    recordOf("app.bsky.feed.like", {
      subject: refOf(uri),
      createdAt: new Date(indexedAt.getTime() - ageMs).toISOString(),
    }),
  );

const postUri = uriOf("app.bsky.feed.post");
const parentUri = uriOf("app.bsky.feed.post", "parent");
const rootUri = uriOf("app.bsky.feed.post", "root");
const generatorUri = uriOf("app.bsky.feed.generator");
const listUri = uriOf("app.bsky.graph.list");

const reply = postOf({
  reply: { parent: refOf(parentUri), root: refOf(rootUri) },
});
const repost = Repost.fromRecord(
  recordOf("app.bsky.feed.repost", { subject: refOf(postUri) }),
);
const follow = Follow.fromRecord(
  recordOf("app.bsky.graph.follow", { subject }),
);
const listItem = ListItem.fromRecord(
  recordOf("app.bsky.graph.listitem", { subject, list: listUri }),
);
const profile = Profile.fromRecord(recordOf("app.bsky.actor.profile", {}));
const pinnedProfile = Profile.fromRecord(
  recordOf("app.bsky.actor.profile", { pinnedPost: refOf(postUri) }),
);

describe("storagePolicy", () => {
  describe("saves", () => {
    describe.each([
      { originName: "ライブ", origin: live },
      { originName: "バックフィル", origin: backfill },
    ])("$originName", ({ origin }) => {
      test.each([
        { name: "メンバー", relation: member, toFollowers: true, all: true },
        {
          name: "追跡アカウント",
          relation: tracked,
          toFollowers: true,
          all: false,
        },
        {
          name: "メンバー宛てに書いた追跡アカウント",
          relation: { ...tracked, addressesMember: true },
          toFollowers: true,
          all: true,
        },
        {
          name: "メンバー宛てに書いたその他のアカウント",
          relation: addressing,
          toFollowers: true,
          all: true,
        },
        {
          name: "その他のアカウント",
          relation: other,
          toFollowers: false,
          all: false,
        },
      ])(
        "$nameの場合、フォロワーに届くレコードの保存は$toFollowers、届かないレコードの保存は$all",
        ({ relation, toFollowers, all }) => {
          // act
          const results = [true, false].map((reachesFollowers) =>
            storagePolicy.saves({
              origin,
              record: { reachesFollowers },
              relation,
            }),
          );

          // assert
          expect(results).toEqual([toFollowers, all]);
        },
      );
    });

    test("取得しに行ったレコードの場合、メンバーと関係がなくても保存する", () => {
      // act
      const result = storagePolicy.saves({
        origin: fetched,
        record: { reachesFollowers: false },
        relation: other,
      });

      // assert
      expect(result).toBe(true);
    });
  });

  describe("recordsToFetch", () => {
    test.each([
      { name: "引用も返信先もない投稿", record: postOf(), expected: [] },
      { name: "投稿の引用", record: quoteOf(postUri), expected: [postUri] },
      {
        name: "フィードの引用",
        record: quoteOf(generatorUri),
        expected: [generatorUri],
      },
      { name: "リストの引用", record: quoteOf(listUri), expected: [] },
      { name: "返信", record: reply, expected: [parentUri, rootUri] },
      { name: "リポスト", record: repost, expected: [postUri] },
      {
        name: "固定した投稿のあるプロフィール",
        record: pinnedProfile,
        expected: [postUri],
      },
      { name: "固定した投稿のないプロフィール", record: profile, expected: [] },
      { name: "フォロー", record: follow, expected: [] },
      { name: "リスト項目", record: listItem, expected: [] },
      {
        name: "その他のレコード",
        record: { accountDid: follow.accountDid },
        expected: [],
      },
    ])(
      "$nameの場合、作者がメンバーかによらず同じ関連レコードを取りに行く",
      ({ record, expected }) => {
        // act
        const results = [member, other].map((relation) =>
          storagePolicy
            .recordsToFetch({ origin: live, record, relation })
            .map(String),
        );

        // assert
        expect(results).toEqual([expected, expected]);
      },
    );

    test.each([
      { name: "引用", record: quoteOf(postUri), expected: [postUri] },
      { name: "リポスト", record: repost, expected: [postUri] },
      { name: "返信", record: reply, expected: [] },
      {
        name: "固定した投稿のあるプロフィール",
        record: pinnedProfile,
        expected: [],
      },
    ])(
      "取得しに行った$nameの場合、返信先と固定した投稿は取りに行かない",
      ({ record, expected }) => {
        // act
        const uris = storagePolicy.recordsToFetch({
          origin: fetched,
          record,
          relation: other,
        });

        // assert
        expect(uris.map(String)).toEqual(expected);
      },
    );

    test.each([
      {
        name: "メンバーがちょうど30日前にした、投稿へのいいね",
        record: likeOf(postUri, 30 * DAY_MS),
        relation: member,
        expected: [postUri],
      },
      {
        name: "メンバーが30日より前にした、投稿へのいいね",
        record: likeOf(postUri, 30 * DAY_MS + 1),
        relation: member,
        expected: [],
      },
      {
        name: "メンバーのフィードへのいいね",
        record: likeOf(generatorUri),
        relation: member,
        expected: [],
      },
      {
        name: "追跡アカウントの投稿へのいいね",
        record: likeOf(postUri),
        relation: tracked,
        expected: [],
      },
      {
        name: "メンバー宛ての、メンバー以外のいいね",
        record: likeOf(postUri),
        relation: addressing,
        expected: [],
      },
    ])(
      "$nameの場合、取りに行くレコードは$expected",
      ({ record, relation, expected }) => {
        // act
        const uris = storagePolicy.recordsToFetch({
          origin: live,
          record,
          relation,
        });

        // assert
        expect(uris.map(String)).toEqual(expected);
      },
    );
  });

  describe("accountsToFetch", () => {
    test.each([
      { name: "メンバーのフォロー", record: follow, relation: member },
      { name: "メンバーのリスト項目", record: listItem, relation: member },
    ])("$nameの場合、作者と相手を取りに行く", ({ record, relation }) => {
      // act
      const dids = storagePolicy.accountsToFetch({ record, relation });

      // assert
      expect(dids).toEqual([author, subject]);
    });

    test.each([
      { name: "追跡アカウントのフォロー", record: follow, relation: tracked },
      {
        name: "追跡アカウントのリスト項目",
        record: listItem,
        relation: tracked,
      },
      {
        name: "メンバーへのその他のアカウントのフォロー",
        record: follow,
        relation: addressing,
      },
      { name: "メンバーの投稿", record: postOf(), relation: member },
      { name: "メンバーのいいね", record: likeOf(postUri), relation: member },
    ])("$nameの場合、作者だけを取りに行く", ({ record, relation }) => {
      // act
      const dids = storagePolicy.accountsToFetch({ record, relation });

      // assert
      expect(dids).toEqual([author]);
    });
  });

  describe("tracksFollowee", () => {
    test.each([
      { name: "メンバー", relation: member, expected: true },
      { name: "追跡アカウント", relation: tracked, expected: false },
      {
        name: "メンバーをフォローしたその他のアカウント",
        relation: addressing,
        expected: false,
      },
    ])(
      "フォローした人が$nameの場合、フォロー先を追跡するかは$expected",
      ({ relation, expected }) => {
        // act
        const result = storagePolicy.tracksFollowee(relation);

        // assert
        expect(result).toBe(expected);
      },
    );
  });
});
