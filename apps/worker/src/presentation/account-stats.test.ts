import { asDid } from "@atproto/did";
import type { RecordEvent } from "@atproto/tap";
import { schema } from "@repo/db";
import { accountFactory, randomCid, testSetup } from "@repo/test-utils";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const recordEvent = async ({
  did,
  collection,
  rkey,
  action = "create",
  record,
}: {
  did: string;
  collection: "app.bsky.graph.follow" | "app.bsky.feed.post";
  rkey: string;
  action?: "create" | "delete";
  record?: { [key: string]: unknown };
}): Promise<RecordEvent> => ({
  id: 1,
  type: "record",
  action,
  did: asDid(did),
  rev: "3aaaaaaaaaaaa",
  collection,
  rkey,
  ...(action === "delete"
    ? {}
    : { cid: await randomCid(), record: { $type: collection, ...record } }),
  live: true,
});

describe("アカウントの統計", () => {
  const { ctx } = testSetup;

  const statsOf = async (did: string) => {
    const [row] = await ctx.db
      .select()
      .from(schema.accountStats)
      .where(eq(schema.accountStats.accountDid, did));
    return row;
  };

  const setup = async () => {
    const { indexCommit } = await setupJobTest();
    const member = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .create();
    const followee = await accountFactory(ctx.db).create();
    const follow = (action?: "create" | "delete") =>
      recordEvent({
        did: member.did,
        collection: "app.bsky.graph.follow",
        rkey: "follow",
        action,
        record: { subject: followee.did, createdAt: new Date().toISOString() },
      });
    const post = (action?: "create" | "delete") =>
      recordEvent({
        did: member.did,
        collection: "app.bsky.feed.post",
        rkey: "post",
        action,
        record: { text: "投稿", createdAt: new Date().toISOString() },
      });
    return { indexCommit, member, followee, follow, post };
  };

  test("accountStats-1: フォローを保存・削除すると、フォロー数とフォロワー数をすぐ増減する", async () => {
    // arrange
    const { indexCommit, member, followee, follow } = await setup();

    // act
    await indexCommit(await follow());
    const afterSave = [await statsOf(member.did), await statsOf(followee.did)];
    await indexCommit(await follow("delete"));

    // assert
    expect(afterSave).toMatchObject([
      { followsCount: 1 },
      { followersCount: 1 },
    ]);
    expect(await statsOf(member.did)).toMatchObject({ followsCount: 0 });
    expect(await statsOf(followee.did)).toMatchObject({ followersCount: 0 });
  });

  test("accountStats-2: 投稿を保存・削除すると、投稿数をすぐ増減する", async () => {
    // arrange
    const { indexCommit, member, post } = await setup();

    // act
    await indexCommit(await post());
    const afterSave = await statsOf(member.did);
    await indexCommit(await post("delete"));

    // assert
    expect(afterSave).toMatchObject({ postsCount: 1 });
    expect(await statsOf(member.did)).toMatchObject({ postsCount: 0 });
  });

  test("accountStats-3: 保存済みのレコードがもう一度届いても、数を変えない", async () => {
    // arrange
    const { indexCommit, member, followee, follow, post } = await setup();

    // act
    await indexCommit(await follow());
    await indexCommit(await follow());
    await indexCommit(await post());
    await indexCommit(await post());

    // assert
    expect(await statsOf(member.did)).toMatchObject({
      followsCount: 1,
      postsCount: 1,
    });
    expect(await statsOf(followee.did)).toMatchObject({ followersCount: 1 });
  });

  test("accountStats-4: 保存していないレコードの削除が届いても、数を変えない", async () => {
    // arrange
    const { indexCommit, member, followee, follow, post } = await setup();
    await indexCommit(await follow());
    await indexCommit(await post());

    // act
    await indexCommit(await follow("delete"));
    await indexCommit(await follow("delete"));
    await indexCommit(await post("delete"));
    await indexCommit(await post("delete"));

    // assert
    expect(await statsOf(member.did)).toMatchObject({
      followsCount: 0,
      postsCount: 0,
    });
    expect(await statsOf(followee.did)).toMatchObject({ followersCount: 0 });
  });
});
