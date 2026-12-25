import getPreferences from "@repo/client/app/bsky/actor/getPreferences";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.actor.getPreferences", () => {
  test("getPreferences-1: Followingフィードをピン留めした設定を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const res = await client.call(getPreferences);

    // assert
    expect(res.preferences).toMatchObject([
      {
        $type: "app.bsky.actor.defs#savedFeedsPrefV2",
        items: [{ type: "timeline", value: "following", pinned: true }],
      },
    ]);
  });
});
