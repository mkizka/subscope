import type { AfterCommitContext } from "@repo/common/interface";
import { beforeEach, describe, expect, test } from "vitest";

import { accountFactory } from "../../../domain/account.factory.js";
import { Origin } from "../../../domain/origin.js";
import { recordFactory } from "../../../domain/record.factory.js";
import {
  afterCommit,
  testRegistry,
  type TestServices,
} from "../../../shared/test-utils.js";

describe("FollowIndexer", () => {
  let followIndexer: TestServices["followIndexer"];
  let followRepo: TestServices["followRepository"];
  let registrationQuery: TestServices["registrationQuery"];
  let db: TestServices["db"];
  let ctx: AfterCommitContext;
  beforeEach(async () => {
    const services = await testRegistry.resolve();
    followIndexer = services.followIndexer;
    followRepo = services.followRepository;
    registrationQuery = services.registrationQuery;
    db = services.db;
    ctx = { db, afterCommit };
  });

  describe("index", () => {
    test("フォローレコードを正しく保存する", async () => {
      // arrange
      const follower = accountFactory();
      const followee = accountFactory();
      registrationQuery.add(follower.did);
      const record = recordFactory({
        uri: `at://${follower.did}/app.bsky.graph.follow/followrkey123`,
        json: {
          $type: "app.bsky.graph.follow",
          subject: followee.did,
          createdAt: new Date().toISOString(),
        },
      });

      // act
      await followIndexer.index({ ctx, record, origin: Origin.live() });

      // assert
      const follow = await followRepo.find({ ctx, uri: record.uri });
      expect(follow).toMatchObject({
        uri: record.uri.toString(),
        cid: record.cid,
        accountDid: follower.did,
        subjectDid: followee.did,
      });
    });
  });
});
