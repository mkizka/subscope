import getFollowers from "@repo/client/app/bsky/graph/getFollowers";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("フォロー状態", () => {
  test("viewerFollowing-1: 閲覧者がフォローしているアカウントのビューには、viewer.followingにフォローのURIを含める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const account = await seed.account("account");
    const other = await seed.account("other");
    await other.follow(account);
    const viewerFollow = await viewer.follow(other);
    loginAs(viewer.did);

    // act
    const res = await client.call(getFollowers, { actor: account.did });

    // assert
    expect(res.followers[0]?.viewer?.following).toBe(viewerFollow.uri);
  });
});
