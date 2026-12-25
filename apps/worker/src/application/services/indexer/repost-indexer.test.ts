import { fakeCid } from "@repo/common-dev";
import { beforeEach, describe, expect, test } from "vitest";

import { accountFactory } from "../../../domain/account.factory.js";
import { Origin } from "../../../domain/origin.js";
import { recordFactory } from "../../../domain/record.factory.js";
import {
  afterCommit,
  testRegistry,
  type TestServices,
} from "../../../shared/test-utils.js";

describe("RepostIndexer", () => {
  let repostIndexer: TestServices["repostIndexer"];
  let registrationQuery: TestServices["registrationQuery"];
  let notificationRepo: TestServices["notificationRepository"];
  let db: TestServices["db"];
  beforeEach(async () => {
    const services = await testRegistry.resolve();
    repostIndexer = services.repostIndexer;
    registrationQuery = services.registrationQuery;
    notificationRepo = services.notificationRepository;
    db = services.db;
  });

  describe("index", () => {
    test("notify-4: リポストされた投稿の作者に repost の通知を作る", async () => {
      // arrange
      const reposter = accountFactory();
      const author = accountFactory();
      registrationQuery.add(author.did);
      const subjectUri = `at://${author.did}/app.bsky.feed.post/123`;
      const record = recordFactory({
        uri: `at://${reposter.did}/app.bsky.feed.repost/repostrkey`,
        json: {
          $type: "app.bsky.feed.repost",
          subject: { uri: subjectUri, cid: fakeCid() },
          createdAt: new Date().toISOString(),
        },
      });

      // act
      await repostIndexer.index({
        ctx: { db, afterCommit },
        record,
        origin: Origin.live(),
      });

      // assert
      expect(notificationRepo.findAll()).toMatchObject([
        {
          recordUri: record.uri.toString(),
          recipientDid: author.did,
          authorDid: reposter.did,
          reason: "repost",
          reasonSubject: subjectUri,
        },
      ]);
    });
  });
});
