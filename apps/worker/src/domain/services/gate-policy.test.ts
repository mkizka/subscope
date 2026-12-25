import { fakeCid } from "@repo/common/test";
import { describe, expect, test } from "vitest";

import { Gate } from "../gate.js";
import { Origin } from "../origin.js";
import { Post } from "../post.js";
import { recordFactory } from "../record.factory.js";
import { GatePolicy } from "./gate-policy.js";

const owner = "did:plc:owner";
const replier = "did:plc:replier";
const ownerPostUri = `at://${owner}/app.bsky.feed.post/root`;
const createdAt = new Date().toISOString();

const postOf = (did: string, fields: object = {}) =>
  Post.fromRecord(
    recordFactory({
      uri: `at://${did}/app.bsky.feed.post/post`,
      json: { $type: "app.bsky.feed.post", text: "@", createdAt, ...fields },
    }),
  );

const quoteOf = (did: string, uri: string) =>
  postOf(did, {
    embed: { $type: "app.bsky.embed.record", record: { uri, cid: fakeCid() } },
  });

const replyOf = (did: string, uri: string) => {
  const ref = { uri, cid: fakeCid() };
  return postOf(did, { reply: { root: ref, parent: ref } });
};

const origins = {
  live: Origin.live(),
  backfill: Origin.backfill(),
  fetched: Origin.fromFetchJob({ live: true, depth: 0 }),
};

describe("GatePolicy", () => {
  const gatePolicy = new GatePolicy();

  describe("postgateSubject", () => {
    test.each([
      {
        name: "リアルタイムに受け取った他人の投稿の引用の",
        origin: origins.live,
        post: quoteOf(replier, ownerPostUri),
        expected: ownerPostUri,
      },
      {
        name: "バックフィルした引用の",
        origin: origins.backfill,
        post: quoteOf(replier, ownerPostUri),
        expected: undefined,
      },
      {
        name: "PDSから取得した引用の",
        origin: origins.fetched,
        post: quoteOf(replier, ownerPostUri),
        expected: undefined,
      },
      {
        name: "自分の投稿の引用の",
        origin: origins.live,
        post: quoteOf(owner, ownerPostUri),
        expected: undefined,
      },
      {
        name: "投稿以外の埋め込みの",
        origin: origins.live,
        post: quoteOf(replier, `at://${owner}/app.bsky.feed.generator/feed`),
        expected: undefined,
      },
      {
        name: "何も引用していない",
        origin: origins.live,
        post: postOf(replier),
        expected: undefined,
      },
    ])("$name場合、$expectedを返す", ({ origin, post, expected }) => {
      // act
      const subject = gatePolicy.postgateSubject({ origin, post });

      // assert
      expect(subject?.toString()).toBe(expected);
    });
  });

  describe("threadgateSubject", () => {
    test.each([
      {
        name: "リアルタイムに受け取った他人のスレッドへの返信の",
        origin: origins.live,
        post: replyOf(replier, ownerPostUri),
        expected: ownerPostUri,
      },
      {
        name: "バックフィルした返信の",
        origin: origins.backfill,
        post: replyOf(replier, ownerPostUri),
        expected: undefined,
      },
      {
        name: "PDSから取得した返信の",
        origin: origins.fetched,
        post: replyOf(replier, ownerPostUri),
        expected: undefined,
      },
      {
        name: "自分のスレッドへの返信の",
        origin: origins.live,
        post: replyOf(owner, ownerPostUri),
        expected: undefined,
      },
      {
        name: "起点が投稿以外の返信の",
        origin: origins.live,
        post: replyOf(replier, `at://${owner}/app.bsky.feed.generator/feed`),
        expected: undefined,
      },
      {
        name: "返信ではない",
        origin: origins.live,
        post: postOf(replier),
        expected: undefined,
      },
    ])("$name場合、$expectedを返す", ({ origin, post, expected }) => {
      // act
      const subject = gatePolicy.threadgateSubject({ origin, post });

      // assert
      expect(subject?.toString()).toBe(expected);
    });
  });

  describe("violatesThreadgate", () => {
    const rules = ["mention", "following", "follower", "list"] as const;
    type Rule = (typeof rules)[number];

    const subsets = rules.reduce<Rule[][]>(
      (acc, rule) => acc.flatMap((subset) => [subset, [...subset, rule]]),
      [[]],
    );

    const threadgateOf = (allow?: Rule[]) =>
      Gate.fromRecord(
        recordFactory({
          uri: `at://${owner}/app.bsky.feed.threadgate/root`,
          json: {
            $type: "app.bsky.feed.threadgate",
            post: ownerPostUri,
            allow: allow?.map((rule) => ({
              $type: `app.bsky.feed.threadgate#${rule}Rule`,
              ...(rule === "list" && {
                list: `at://${owner}/app.bsky.graph.list/list`,
              }),
            })),
            createdAt,
          },
        }),
      );

    const rootPostOf = (mentionedDid: string) =>
      postOf(owner, {
        facets: [
          {
            index: { byteStart: 0, byteEnd: 1 },
            features: [
              { $type: "app.bsky.richtext.facet#mention", did: mentionedDid },
            ],
          },
        ],
      });

    const violates = ({
      allow,
      satisfied,
    }: {
      allow?: Rule[];
      satisfied: Rule[];
    }) =>
      gatePolicy.violatesThreadgate({
        reply: replyOf(replier, ownerPostUri),
        threadgate: threadgateOf(allow),
        rootPost: rootPostOf(
          satisfied.includes("mention") ? replier : "did:plc:other",
        ),
        ownerFollowsReplier: satisfied.includes("following"),
        replierFollowsOwner: satisfied.includes("follower"),
        replierIsListed: satisfied.includes("list"),
      });

    test.each(
      subsets.flatMap((allow) =>
        subsets.map((satisfied) => ({
          allow,
          satisfied,
          expected: !allow.some((rule) => satisfied.includes(rule)),
        })),
      ),
    )(
      "規則が$allowで返信者が$satisfiedに当てはまる場合、$expectedを返す",
      ({ allow, satisfied, expected }) => {
        // act
        const result = violates({ allow, satisfied });

        // assert
        expect(result).toBe(expected);
      },
    );

    test("返信できる人の規則が無い場合、違反にしない", () => {
      // act
      const result = violates({ satisfied: [] });

      // assert
      expect(result).toBe(false);
    });

    test("メンションの規則があり起点の投稿を保存していない場合、違反にする", () => {
      // act
      const result = gatePolicy.violatesThreadgate({
        reply: replyOf(replier, ownerPostUri),
        threadgate: threadgateOf(["mention"]),
        rootPost: null,
        ownerFollowsReplier: false,
        replierFollowsOwner: false,
        replierIsListed: false,
      });

      // assert
      expect(result).toBe(true);
    });
  });
});
