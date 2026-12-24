import { asAtUriString, AtUri } from "@atproto/syntax";
import getPostThreadOtherV2 from "@repo/client/app/bsky/unspecced/getPostThreadOtherV2";
import {
  accountFactory,
  postFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.unspecced.getPostThreadOtherV2", () => {
  const { ctx } = testSetup;

  const createAccount = () =>
    accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();

  const createPost = (
    author: Awaited<ReturnType<typeof createAccount>>,
    index = 0,
  ) => {
    const at = new Date(Date.UTC(2026, 0, 1, 0, 0, index));
    return postFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => author })
            .create(),
      })
      .props({ createdAt: () => at, indexedAt: () => at });
  };

  const hideReplies = (root: { uri: string }, hidden: { uri: string }[]) => {
    const rootUri = new AtUri(root.uri);
    return recordFactory(ctx.db, "app.bsky.feed.threadgate")
      .vars({ accountDid: () => rootUri.did })
      .props({
        uri: () =>
          AtUri.make(
            rootUri.did,
            "app.bsky.feed.threadgate",
            rootUri.rkey,
          ).toString(),
        json: () => ({
          $type: "app.bsky.feed.threadgate",
          post: root.uri,
          createdAt: new Date().toISOString(),
          hiddenReplies: hidden.map((post) => post.uri),
        }),
      })
      .create();
  };

  test("getPostThreadOtherV2-1: スレッド主が隠した、アンカー投稿への直接のリプライを、depth 1・hiddenByThreadgateをtrueにして新しい順に返す", async () => {
    // arrange
    const { client } = await setupApiTest();
    const op = await createAccount();
    const other = await createAccount();
    const root = await createPost(op).create();
    const anchor = await createPost(op)
      .use((t) => t.asReplyTo(root))
      .create();
    const older = await createPost(other, 1)
      .use((t) => t.asReplyTo(anchor, root))
      .create();
    const newer = await createPost(other, 2)
      .use((t) => t.asReplyTo(anchor, root))
      .create();
    const visible = await createPost(other, 3)
      .use((t) => t.asReplyTo(anchor, root))
      .create();
    const nested = await createPost(other, 4)
      .use((t) => t.asReplyTo(older, root))
      .create();
    await hideReplies(root, [older, newer, nested]);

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

  test("getPostThreadOtherV2-2: 閲覧者自身のリプライは返さない", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const op = await createAccount();
    const viewer = await createAccount();
    const root = await createPost(op).create();
    const reply = await createPost(viewer)
      .use((t) => t.asReplyTo(root))
      .create();
    await hideReplies(root, [reply]);
    loginAs(viewer.did);

    // act
    const res = await client.call(getPostThreadOtherV2, {
      anchor: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toEqual([]);
  });

  test("getPostThreadOtherV2-3: ハンドルを解決できないURIには、空の配列を返す", async () => {
    // arrange
    const { client } = await setupApiTest();

    // act
    const res = await client.call(getPostThreadOtherV2, {
      anchor: "at://notfound.example/app.bsky.feed.post/notfound",
    });

    // assert
    expect(res.thread).toEqual([]);
  });
});
