import { asDatetimeString, toDatetimeString } from "@atproto/syntax";
import getUnreadCount from "@repo/client/app/bsky/notification/getUnreadCount";
import updateSeen from "@repo/client/app/bsky/notification/updateSeen";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.notification.updateSeen", () => {
  test("updateSeen-1: 認証がないリクエストには401を返す", async ({ db }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(updateSeen, {
      seenAt: asDatetimeString("2024-01-01T00:00:00.000Z"),
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("updateSeen-2: 指定した時刻以前の通知を既読にする", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const read = await bob.follow(alice);
    const unread = await carol.follow(alice);
    await seed.notification(alice, { reason: "follow", record: read });
    await seed.notification(alice, { reason: "follow", record: unread });
    loginAs(alice.did);

    // act
    await client.call(updateSeen, { seenAt: toDatetimeString(read.createdAt) });

    // assert
    const res = await client.call(getUnreadCount);
    expect(res).toEqual({ count: 1 });
  });
});
