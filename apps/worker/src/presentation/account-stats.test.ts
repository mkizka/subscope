import type { Did } from "@atproto/did";
import type { RecordEvent } from "@atproto/tap";
import { test as base } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const recordEvent = ({
  did,
  collection,
  rkey,
  action = "create",
  record,
}: {
  did: Did;
  collection: "app.bsky.graph.follow" | "app.bsky.feed.post";
  rkey: string;
  action?: "create" | "delete";
  record?: { [key: string]: unknown };
}): RecordEvent => ({
  id: 1,
  type: "record",
  action,
  did,
  rev: "3aaaaaaaaaaaa",
  collection,
  rkey,
  ...(action === "delete"
    ? {}
    : { cid: fakeCid(), record: { $type: collection, ...record } }),
  live: true,
});

describe("アカウントの統計", () => {
  const test = base.extend("setup", async ({ db, seed }) => {
    const { indexCommit } = await setupJobTest(db);
    const member = await seed.member("member");
    const followee = await seed.account("followee");
    const statsOf = async (did: Did) => {
      const [row] = await db
        .select()
        .from(schema.accountStats)
        .where(eq(schema.accountStats.accountDid, did));
      return row;
    };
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
    return { indexCommit, member, followee, statsOf, follow, post };
  });

  test("accountStats-1: フォローを保存・削除すると、フォロー数とフォロワー数をすぐ増減する", async ({
    setup,
  }) => {
    // arrange
    const { indexCommit, member, followee, follow, statsOf } = setup;

    // act
    await indexCommit(follow());
    const afterSave = [await statsOf(member.did), await statsOf(followee.did)];
    await indexCommit(follow("delete"));

    // assert
    expect(afterSave).toMatchObject([
      { followsCount: 1 },
      { followersCount: 1 },
    ]);
    expect(await statsOf(member.did)).toMatchObject({ followsCount: 0 });
    expect(await statsOf(followee.did)).toMatchObject({ followersCount: 0 });
  });

  test("accountStats-2: 投稿を保存・削除すると、投稿数をすぐ増減する", async ({
    setup,
  }) => {
    // arrange
    const { indexCommit, member, post, statsOf } = setup;

    // act
    await indexCommit(post());
    const afterSave = await statsOf(member.did);
    await indexCommit(post("delete"));

    // assert
    expect(afterSave).toMatchObject({ postsCount: 1 });
    expect(await statsOf(member.did)).toMatchObject({ postsCount: 0 });
  });

  test("accountStats-3: 保存済みのレコードがもう一度届いても、数を変えない", async ({
    setup,
  }) => {
    // arrange
    const { indexCommit, member, followee, follow, post, statsOf } = setup;

    // act
    await indexCommit(follow());
    await indexCommit(follow());
    await indexCommit(post());
    await indexCommit(post());

    // assert
    expect(await statsOf(member.did)).toMatchObject({
      followsCount: 1,
      postsCount: 1,
    });
    expect(await statsOf(followee.did)).toMatchObject({ followersCount: 1 });
  });

  test("accountStats-4: 保存していないレコードの削除が届いても、数を変えない", async ({
    setup,
  }) => {
    // arrange
    const { indexCommit, member, followee, follow, post, statsOf } = setup;
    await indexCommit(follow());
    await indexCommit(post());

    // act
    await indexCommit(follow("delete"));
    await indexCommit(follow("delete"));
    await indexCommit(post("delete"));
    await indexCommit(post("delete"));

    // assert
    expect(await statsOf(member.did)).toMatchObject({
      followsCount: 0,
      postsCount: 0,
    });
    expect(await statsOf(followee.did)).toMatchObject({ followersCount: 0 });
  });
});
