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

describe("LikeIndexer", () => {
  let likeIndexer: TestServices["likeIndexer"];
  let registrationQuery: TestServices["registrationQuery"];
  let notificationRepo: TestServices["notificationRepository"];
  let db: TestServices["db"];
  beforeEach(async () => {
    const services = await testRegistry.resolve();
    likeIndexer = services.likeIndexer;
    registrationQuery = services.registrationQuery;
    notificationRepo = services.notificationRepository;
    db = services.db;
  });

  describe("index", () => {
    test.each([
      {
        name: "notify-1: 通知はメンバー宛てにだけ作る",
        isMember: false,
        isSelf: false,
        expected: [],
      },
      {
        name: "notify-2: 自分自身の操作では通知を作らない",
        isMember: true,
        isSelf: true,
        expected: [],
      },
      {
        name: "notify-3: いいねされた投稿の作者に like の通知を作る",
        isMember: true,
        isSelf: false,
        expected: [{ reason: "like" }],
      },
    ])("$name", async ({ isMember, isSelf, expected }) => {
      // arrange
      const liker = accountFactory();
      const author = isSelf ? liker : accountFactory();
      registrationQuery.add(liker.did);
      if (isMember) {
        registrationQuery.add(author.did);
      }
      const record = recordFactory({
        uri: `at://${liker.did}/app.bsky.feed.like/likerkey`,
        json: {
          $type: "app.bsky.feed.like",
          subject: {
            uri: `at://${author.did}/app.bsky.feed.post/123`,
            cid: fakeCid(),
          },
          createdAt: new Date().toISOString(),
        },
      });

      // act
      await likeIndexer.index({
        ctx: { db, afterCommit },
        record,
        origin: Origin.live(),
      });

      // assert
      expect(notificationRepo.findAll()).toMatchObject(expected);
    });

    test.each([
      { name: "バックフィルで受け取ったレコード", origin: Origin.backfill() },
      {
        name: "取得しに行ったレコード",
        origin: Origin.fromFetchJob({ live: true, depth: 0 }),
      },
    ])(
      "notify-9: 通知はリアルタイムに受け取ったレコードでだけ作り、バックフィルや取得しに行ったレコードでは作らない ($name)",
      async ({ origin }) => {
        // arrange
        const liker = accountFactory();
        const author = accountFactory();
        registrationQuery.add(author.did);
        const record = recordFactory({
          uri: `at://${liker.did}/app.bsky.feed.like/likerkey`,
          json: {
            $type: "app.bsky.feed.like",
            subject: {
              uri: `at://${author.did}/app.bsky.feed.post/123`,
              cid: fakeCid(),
            },
            createdAt: new Date().toISOString(),
          },
        });

        // act
        await likeIndexer.index({ ctx: { db, afterCommit }, record, origin });

        // assert
        expect(notificationRepo.findAll()).toEqual([]);
      },
    );

    test.each([
      {
        name: "受信の2日より前に作られたレコード",
        createdAgoMs: 49 * 60 * 60 * 1000,
        expected: [],
      },
      {
        name: "受信が遅れたが、受信の2日以内に作られたレコード",
        createdAgoMs: 47 * 60 * 60 * 1000,
        expected: [{ reason: "like" }],
      },
    ])(
      "notify-12: 受け取った時刻より2日以上前に作られたレコードでは通知を作らない ($name)",
      async ({ createdAgoMs, expected }) => {
        // arrange
        const liker = accountFactory();
        const author = accountFactory();
        registrationQuery.add(author.did);
        const receivedAt = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const record = recordFactory({
          uri: `at://${liker.did}/app.bsky.feed.like/likerkey`,
          json: {
            $type: "app.bsky.feed.like",
            subject: {
              uri: `at://${author.did}/app.bsky.feed.post/123`,
              cid: fakeCid(),
            },
            createdAt: new Date(
              receivedAt.getTime() - createdAgoMs,
            ).toISOString(),
          },
        });

        // act
        await likeIndexer.index({
          ctx: { db, afterCommit },
          record,
          origin: Origin.live(receivedAt),
        });

        // assert
        expect(notificationRepo.findAll()).toMatchObject(expected);
      },
    );
  });
});
