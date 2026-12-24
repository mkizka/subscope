import { asAtUriString } from "@atproto/syntax";
import getPostThread from "@repo/client/app/bsky/feed/getPostThread";
import {
  accountFactory,
  likeFactory,
  postFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getPostThread", () => {
  const { ctx } = testSetup;

  test("getPostThread-1: 指定した投稿の親投稿とリプライをthreadViewPostに含める", async () => {
    // arrange
    const { client } = await setupApiTest();
    const author = await accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();
    const createPost = () =>
      postFactory(ctx.db).vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => author })
            .create(),
      });
    const root = await createPost().create();
    const target = await createPost()
      .use((t) => t.asReplyTo(root))
      .create();
    const reply = await createPost()
      .use((t) => t.asReplyTo(target, root))
      .create();

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(target.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      $type: "app.bsky.feed.defs#threadViewPost",
      post: { uri: target.uri },
      parent: { post: { uri: root.uri } },
      replies: [{ post: { uri: reply.uri } }],
    });
  });

  test("getPostThread-3: スレッド主がいいねした投稿は、そのいいねのURIをthreadContext.rootAuthorLikeに含める", async () => {
    // arrange
    const { client } = await setupApiTest();
    const op = await accountFactory(ctx.db).create();
    const root = await postFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => op })
            .create(),
      })
      .create();
    const liked = await postFactory(ctx.db)
      .use((t) => t.asReplyTo(root))
      .create();
    const notLiked = await postFactory(ctx.db)
      .use((t) => t.asReplyTo(root))
      .create();
    const like = await likeFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.like")
            .vars({ account: () => op })
            .create(),
        subject: () => liked,
      })
      .create();

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      replies: expect.arrayContaining([
        expect.objectContaining({
          post: expect.objectContaining({ uri: liked.uri }),
          threadContext: { rootAuthorLike: like.uri },
        }),
        expect.objectContaining({
          post: expect.objectContaining({ uri: notLiked.uri }),
          threadContext: {},
        }),
      ]),
    });
  });

  test("threadgate-8: 返信制限に違反した返信は、スレッドのリプライに含めない", async () => {
    // arrange
    const { client } = await setupApiTest();
    const root = await postFactory(ctx.db).create();
    const reply = await postFactory(ctx.db)
      .use((t) => t.asReplyTo(root))
      .create();
    await postFactory(ctx.db)
      .use((t) => t.asReplyTo(root))
      .props({ violatesThreadgate: () => true })
      .create();

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(root.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      replies: [{ post: { uri: reply.uri } }],
    });
    expect(res.thread).not.toHaveProperty("replies.1");
  });

  test("threadgate-9: 返信制限に違反した返信をスレッドの中心にしたときは、親投稿とリプライを含めない", async () => {
    // arrange
    const { client } = await setupApiTest();
    const root = await postFactory(ctx.db).create();
    const violating = await postFactory(ctx.db)
      .use((t) => t.asReplyTo(root))
      .props({ violatesThreadgate: () => true })
      .create();
    await postFactory(ctx.db)
      .use((t) => t.asReplyTo(violating, root))
      .create();

    // act
    const res = await client.call(getPostThread, {
      uri: asAtUriString(violating.uri),
    });

    // assert
    expect(res.thread).toMatchObject({
      post: { uri: violating.uri },
      replies: [],
    });
    expect(res.thread).not.toHaveProperty("parent");
  });

  test("getPostThread-2: 存在しない投稿には400とNotFoundを返す", async () => {
    // arrange
    const { client } = await setupApiTest();

    // act
    const promise = client.call(getPostThread, {
      uri: "at://did:plc:notfound/app.bsky.feed.post/notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotFound",
    });
  });

  test("getPostThread-4: ハンドルを解決できないURIは、存在しない投稿として扱う", async () => {
    // arrange
    const { client } = await setupApiTest();

    // act
    const promise = client.call(getPostThread, {
      uri: "at://notfound.example/app.bsky.feed.post/notfound",
    });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "NotFound",
    });
  });
});
