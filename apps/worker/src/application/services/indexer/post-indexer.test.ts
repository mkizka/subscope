import { AtUri } from "@atproto/syntax";
import { fakeCid } from "@repo/common-dev";
import { assert, beforeEach, describe, expect, test } from "vitest";

import { accountFactory } from "../../../domain/account.factory.js";
import { Origin } from "../../../domain/origin.js";
import { postFactory } from "../../../domain/post.factory.js";
import { recordFactory } from "../../../domain/record.factory.js";
import {
  afterCommit,
  testRegistry,
  type TestServices,
} from "../../../shared/test-utils.js";

describe("PostIndexer", () => {
  let postIndexer: TestServices["postIndexer"];
  let postRepo: TestServices["postRepository"];
  let registrationQuery: TestServices["registrationQuery"];
  let notificationRepo: TestServices["notificationRepository"];
  let recordRepo: TestServices["recordRepository"];
  let db: TestServices["db"];
  beforeEach(async () => {
    const services = await testRegistry.resolve();
    postIndexer = services.postIndexer;
    postRepo = services.postRepository;
    registrationQuery = services.registrationQuery;
    notificationRepo = services.notificationRepository;
    recordRepo = services.recordRepository;
    db = services.db;
  });

  describe("index", () => {
    const mention = (did: string) => ({
      index: { byteStart: 0, byteEnd: 1 },
      features: [{ $type: "app.bsky.richtext.facet#mention", did }],
    });

    test("notify-7: 引用された投稿の作者に quote の、メンションされたアカウントに mention の通知を作る", async () => {
      const ctx = { db, afterCommit };
      // arrange
      const quoted = accountFactory();
      const mentioned = accountFactory();
      registrationQuery.add(quoted.did);
      registrationQuery.add(mentioned.did);
      const quotedUri = `at://${quoted.did}/app.bsky.feed.post/quoted`;
      const record = recordFactory({
        uri: `at://${accountFactory().did}/app.bsky.feed.post/notify`,
        json: {
          $type: "app.bsky.feed.post",
          text: "@",
          embed: {
            $type: "app.bsky.embed.record",
            record: { uri: quotedUri, cid: fakeCid() },
          },
          facets: [mention(mentioned.did)],
          createdAt: new Date().toISOString(),
        },
      });

      // act
      await postIndexer.index({ ctx, record, origin: Origin.live() });

      // assert
      expect(notificationRepo.findAll()).toMatchObject([
        { recipientDid: mentioned.did, reason: "mention" },
        { recipientDid: quoted.did, reason: "quote", reasonSubject: quotedUri },
      ]);
    });

    test("notify-8: 1つの投稿から同じ相手への通知は mention、quote、reply の優先順で1件にする", async () => {
      const ctx = { db, afterCommit };
      // arrange
      const mentioned = accountFactory();
      const quoted = accountFactory();
      registrationQuery.add(mentioned.did);
      registrationQuery.add(quoted.did);
      const author = accountFactory();
      const cid = fakeCid();
      const postRecord = ({
        rkey,
        did,
        withMention,
      }: {
        rkey: string;
        did: string;
        withMention: boolean;
      }) => {
        const subject = { uri: `at://${did}/app.bsky.feed.post/subject`, cid };
        return recordFactory({
          uri: AtUri.make(author.did, "app.bsky.feed.post", rkey).toString(),
          json: {
            $type: "app.bsky.feed.post",
            text: "@",
            reply: { root: subject, parent: subject },
            embed: { $type: "app.bsky.embed.record", record: subject },
            facets: withMention ? [mention(did)] : [],
            createdAt: new Date().toISOString(),
          },
        });
      };

      // act
      for (const record of [
        postRecord({ rkey: "mention", did: mentioned.did, withMention: true }),
        postRecord({ rkey: "quote", did: quoted.did, withMention: false }),
      ]) {
        await postIndexer.index({ ctx, record, origin: Origin.live() });
      }

      // assert
      expect(notificationRepo.findAll()).toMatchObject([
        { recipientDid: mentioned.did, reason: "mention" },
        { recipientDid: quoted.did, reason: "quote" },
      ]);
    });

    test("notify-6: リプライの親投稿から4つ上までの投稿の作者に reply の通知を作る", async () => {
      const ctx = { db, afterCommit };
      // arrange
      const ancestors = [];
      for (let i = 0; i < 5; i++) {
        const account = accountFactory();
        registrationQuery.add(account.did);
        const { post } = postFactory({
          uri: AtUri.make(
            account.did,
            "app.bsky.feed.post",
            `ancestor${i}`,
          ).toString(),
          replyParent: ancestors[0] && {
            uri: ancestors[0].uri,
            cid: ancestors[0].cid,
          },
        });
        postRepo.add(post);
        ancestors.unshift(post);
      }
      const [parent] = ancestors;
      assert(parent);
      const record = recordFactory({
        uri: `at://${accountFactory().did}/app.bsky.feed.post/reply`,
        json: {
          $type: "app.bsky.feed.post",
          text: "reply",
          reply: {
            root: { uri: parent.uri.toString(), cid: parent.cid },
            parent: { uri: parent.uri.toString(), cid: parent.cid },
          },
          createdAt: new Date().toISOString(),
        },
      });

      // act
      await postIndexer.index({ ctx, record, origin: Origin.live() });

      // assert
      expect(notificationRepo.findAll()).toMatchObject(
        ancestors.slice(0, 4).map((ancestor) => ({
          recipientDid: ancestor.accountDid,
          reason: "reply",
          reasonSubject: ancestor.uri.toString(),
        })),
      );
    });
  });

  describe("引用禁止の違反", () => {
    const quotedDid = accountFactory().did;
    const quotedUri = `at://${quotedDid}/app.bsky.feed.post/quoted`;

    const disableEmbedding = () =>
      recordRepo.add(
        recordFactory({
          uri: `at://${quotedDid}/app.bsky.feed.postgate/quoted`,
          json: {
            $type: "app.bsky.feed.postgate",
            post: quotedUri,
            embeddingRules: [{ $type: "app.bsky.feed.postgate#disableRule" }],
            createdAt: new Date().toISOString(),
          },
        }),
      );

    const quoteRecord = (did: string) =>
      recordFactory({
        uri: `at://${did}/app.bsky.feed.post/quote`,
        json: {
          $type: "app.bsky.feed.post",
          text: "quote",
          embed: {
            $type: "app.bsky.embed.record",
            record: { uri: quotedUri, cid: fakeCid() },
          },
          createdAt: new Date().toISOString(),
        },
      });

    test("notify-10: 引用禁止に違反した引用では quote の通知を作らない", async () => {
      const ctx = { db, afterCommit };
      // arrange
      registrationQuery.add(quotedDid);
      disableEmbedding();
      const record = quoteRecord(accountFactory().did);

      // act
      await postIndexer.index({ ctx, record, origin: Origin.live() });

      // assert
      expect(notificationRepo.findAll()).toEqual([]);
    });
  });
});
