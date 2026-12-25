import { asAtUriString } from "@atproto/syntax";
import getPostThreadOtherV2 from "@repo/client/app/bsky/unspecced/getPostThreadOtherV2";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.unspecced.getPostThreadOtherV2", () => {
  test("getPostThreadOtherV2-1: スレッド主が隠した、アンカー投稿への直接のリプライを、depth 1・hiddenByThreadgateをtrueにして新しい順に返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const op = await seed.account("op");
    const other = await seed.account("other");
    const root = await op.post("ルート");
    const anchor = await op.reply(root, "アンカー");
    const older = await other.reply(anchor, "隠された1");
    const newer = await other.reply(anchor, "隠された2");
    const visible = await other.reply(anchor, "隠されていない");
    const nested = await other.reply(older, "隠された孫");
    await op.threadgate(root, { hiddenReplies: [older, newer, nested] });

    // act
    const res = await client.call(getPostThreadOtherV2, {
      anchor: asAtUriString(anchor.uri),
    });

    // assert
    expect(res.thread.map(({ uri, depth }) => ({ uri, depth }))).toEqual([
      { uri: newer.uri, depth: 1 },
      { uri: older.uri, depth: 1 },
    ]);
    expect(res.thread[0]?.value).toMatchObject({
      $type: "app.bsky.unspecced.defs#threadItemPost",
      hiddenByThreadgate: true,
    });
    expect(res.thread.map(({ uri }) => uri)).not.toContain(visible.uri);
  });

  test("getPostThreadOtherV2-2: 閲覧者自身のリプライは返さない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const op = await seed.account("op");
    const viewer = await seed.member("viewer");
    const root = await op.post("ルート");
    const reply = await viewer.reply(root, "隠された閲覧者自身");
    await op.threadgate(root, { hiddenReplies: [reply] });
    loginAs(viewer.did);

    // act
    const res = await client.call(getPostThreadOtherV2, {
      anchor: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toEqual([]);
  });

  test("getPostThreadOtherV2-3: ハンドルを解決できないURIには、空の配列を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const res = await client.call(getPostThreadOtherV2, {
      anchor: "at://notfound.example/app.bsky.feed.post/notfound",
    });

    // assert
    expect(res.thread).toEqual([]);
  });
});
