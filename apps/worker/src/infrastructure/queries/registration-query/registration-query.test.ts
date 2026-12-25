import { asDid } from "@atproto/did";
import {
  accountFactory,
  followFactory,
  recordFactory,
  registrationFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { RegistrationQuery } from "./registration-query.js";

describe("RegistrationQuery", () => {
  const { ctx } = testSetup;

  const registrationQuery = new RegistrationQuery();

  describe("findMemberRelation", () => {
    test.each([
      {
        name: "メンバー",
        author: "member",
        addressees: [],
        expected: { isMember: true },
      },
      {
        name: "メンバーがフォローしているアカウント",
        author: "followee",
        addressees: [],
        expected: { isFollowedByMember: true },
      },
      {
        name: "メンバー以外だけがフォローしているアカウント",
        author: "nonMemberFollowee",
        addressees: [],
        expected: {},
      },
      {
        name: "メンバー宛てのレコードの作者",
        author: "nonMember",
        addressees: ["followee", "member"],
        expected: { addressesMember: true },
      },
      {
        name: "メンバー以外宛てのレコードの作者",
        author: "nonMember",
        addressees: ["followee"],
        expected: {},
      },
    ] as const)(
      "$nameの場合、当てはまる項目だけをtrueで返す",
      async ({ author, addressees, expected }) => {
        // arrange
        const [member, nonMember, followee, nonMemberFollowee] =
          await accountFactory(ctx.db).createList(4);
        const accounts = { member, nonMember, followee, nonMemberFollowee };
        await registrationFactory(ctx.db)
          .vars({ account: () => member })
          .create();
        for (const [follower, subject] of [
          [member, followee],
          [nonMember, followee],
          [nonMember, nonMemberFollowee],
        ] as const) {
          const record = await recordFactory(ctx.db, "app.bsky.graph.follow")
            .vars({ account: () => follower })
            .create();
          await followFactory(ctx.db)
            .vars({ record: () => record, followee: () => subject })
            .create();
        }

        // act
        const result = await registrationQuery.findMemberRelation(ctx, {
          accountDid: asDid(accounts[author].did),
          addresseeDids: addressees.map((name) => asDid(accounts[name].did)),
        });

        // assert
        expect(result).toEqual({
          isMember: false,
          isFollowedByMember: false,
          addressesMember: false,
          ...expected,
        });
      },
    );
  });

  describe("findMemberDids", () => {
    test("メンバーのDIDだけを返す", async () => {
      // arrange
      const member = await accountFactory(ctx.db).create();
      await accountFactory(ctx.db).create();
      await registrationFactory(ctx.db)
        .vars({ account: () => member })
        .create();

      // act
      const result = await registrationQuery.findMemberDids(ctx);

      // assert
      expect(result).toEqual([member.did]);
    });
  });

  describe("findTrackedDids", () => {
    test("メンバーがフォローしている、メンバー以外のDIDを重複なく返す", async () => {
      // arrange
      const [member1, member2, nonMember, followee, nonMemberFollowee] =
        await accountFactory(ctx.db).createList(5);
      for (const member of [member1, member2]) {
        await registrationFactory(ctx.db)
          .vars({ account: () => member })
          .create();
      }
      const follows = [
        [member1, followee],
        [member2, followee],
        [member1, member2],
        [nonMember, nonMemberFollowee],
      ] as const;
      for (const [follower, subject] of follows) {
        const record = await recordFactory(ctx.db, "app.bsky.graph.follow")
          .vars({ account: () => follower })
          .create();
        await followFactory(ctx.db)
          .vars({ record: () => record, followee: () => subject })
          .create();
      }

      // act
      const result = await registrationQuery.findTrackedDids(ctx);

      // assert
      expect(result).toEqual([followee.did]);
    });
  });
});
