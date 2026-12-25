import { describe, expect, test } from "vitest";

import { AccountKind } from "./account-kind.js";

describe("AccountKind", () => {
  test.each([
    { isMember: true, isFollowedByMember: true, expected: "member" },
    { isMember: true, isFollowedByMember: false, expected: "member" },
    { isMember: false, isFollowedByMember: true, expected: "tracked" },
    { isMember: false, isFollowedByMember: false, expected: "other" },
  ] as const)(
    "メンバーか=$isMember、メンバーがフォローしているか=$isFollowedByMemberの場合、$expectedになる",
    ({ isMember, isFollowedByMember, expected }) => {
      // act
      const kind = AccountKind.fromRelation({ isMember, isFollowedByMember });

      // assert
      expect(kind).toEqual(AccountKind[expected]());
    },
  );
});
