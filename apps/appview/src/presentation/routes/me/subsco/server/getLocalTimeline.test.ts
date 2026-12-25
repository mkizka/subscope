import getLocalTimeline from "@repo/client/me/subsco/server/getLocalTimeline";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("me.subsco.server.getLocalTimeline", () => {
  test("getLocalTimeline-1: メンバーの投稿とリポストを、新しいものほど上に返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.member("alice");
    const bob = await seed.member("bob");
    const subject = await bob.post("古い投稿");
    await alice.repost(subject);
    const recent = await bob.post("新しい投稿");

    // act
    const res = await client.call(getLocalTimeline);

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([
      recent.uri,
      subject.uri,
      subject.uri,
    ]);
  });

  test("getLocalTimeline-2: メンバー以外のアカウントの投稿は含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const member = await seed.member("member");
    const outsider = await seed.account("outsider");
    const memberPost = await member.post("投稿");
    await outsider.post("投稿");

    // act
    const res = await client.call(getLocalTimeline);

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([memberPost.uri]);
  });

  test("getLocalTimeline-3: メンバーのリプライは含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const member = await seed.member("member");
    const parent = await member.post("投稿");
    await member.reply(parent, "リプライ");

    // act
    const res = await client.call(getLocalTimeline);

    // assert
    expect(res.feed.map((item) => item.post.uri)).toEqual([parent.uri]);
  });
});
