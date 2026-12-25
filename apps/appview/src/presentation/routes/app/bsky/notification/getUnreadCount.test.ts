import getUnreadCount from "@repo/client/app/bsky/notification/getUnreadCount";
import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.notification.getUnreadCount", () => {
  test("getUnreadCount-1: 認証がないリクエストには401を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getUnreadCount);

    // assert
    await expect(promise).rejects.toMatchObject({ status: 401 });
  });

  test("getUnreadCount-2: 既読時刻より新しい通知の数を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.account("bob");
    const carol = await seed.account("carol");
    const dave = await seed.account("dave");
    const read = await bob.follow(alice);
    const unread1 = await carol.follow(alice);
    const unread2 = await dave.follow(alice);
    for (const record of [read, unread1, unread2]) {
      await seed.notification(alice, { reason: "follow", record });
    }
    await db
      .update(schema.registrations)
      .set({ seenAt: read.createdAt })
      .where(eq(schema.registrations.accountDid, alice.did));
    loginAs(alice.did);

    // act
    const res = await client.call(getUnreadCount);

    // assert
    expect(res).toEqual({ count: 2 });
  });

  test("getUnreadCount-3: seenAtを指定すると400を返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const alice = await seed.member("alice");
    loginAs(alice.did);

    // act
    const promise = client.call(getUnreadCount, {
      seenAt: "2024-01-03T12:00:00.000Z",
    });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });
});
