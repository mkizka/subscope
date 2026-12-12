import { asAtIdentifierString, asAtUriString } from "@atproto/syntax";
import getProfiles from "@repo/client/app/bsky/actor/getProfiles";
import getPosts from "@repo/client/app/bsky/feed/getPosts";
import getLocalTimeline from "@repo/client/me/subsco/server/getLocalTimeline";
import {
  accountFactory,
  postFactory,
  profileFactory,
  recordFactory,
  repostFactory,
  repostFeedItemFactory,
  testSetup,
} from "@repo/test-utils";
import { describe, expect, test } from "vitest";

import { setupApiTest } from "../../shared/api-test-utils.js";

describe("ログアウト中に見せない", () => {
  const { ctx } = testSetup;

  type Account = Awaited<
    ReturnType<ReturnType<typeof accountFactory>["create"]>
  >;

  const createAccount = () =>
    accountFactory(ctx.db)
      .use((t) => t.withProfile({}))
      .create();

  const createNoUnauthenticatedMember = async () => {
    const account = await accountFactory(ctx.db)
      .use((t) => t.serverMember())
      .props({ isAdmin: () => true })
      .create();
    const record = await recordFactory(ctx.db, "app.bsky.actor.profile")
      .vars({ account: () => account })
      .props({
        uri: () => `at://${account.did}/app.bsky.actor.profile/self`,
        json: () => ({
          $type: "app.bsky.actor.profile",
          labels: {
            $type: "com.atproto.label.defs#selfLabels",
            values: [{ val: "!no-unauthenticated" }],
          },
        }),
      })
      .create();
    await profileFactory(ctx.db)
      .vars({ record: () => record })
      .create();
    return account;
  };

  const createPost = (account: Account) =>
    postFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.post")
            .vars({ account: () => account })
            .create(),
      })
      .create();

  test("noUnauthenticated-1: 認証がなければ、プロフィールのセルフラベルに !no-unauthenticated を付けたアカウントの投稿は応答に含めない", async () => {
    // arrange
    const { client } = await setupApiTest();
    const post = await createPost(await createNoUnauthenticatedMember());
    const visiblePost = await createPost(await createAccount());

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri), asAtUriString(visiblePost.uri)],
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([visiblePost.uri]);
  });

  test("noUnauthenticated-2: 認証がなければ、そのアカウントのリポストは応答に含めない", async () => {
    // arrange
    const { client } = await setupApiTest();
    const member = await createNoUnauthenticatedMember();
    const subject = await createPost(await createAccount());
    const repost = await repostFactory(ctx.db)
      .vars({
        record: () =>
          recordFactory(ctx.db, "app.bsky.feed.repost")
            .vars({ account: () => member })
            .create(),
        subject: () => subject,
      })
      .create();
    await repostFeedItemFactory(ctx.db)
      .vars({ repost: () => repost })
      .create();

    // act
    const res = await client.call(getLocalTimeline);

    // assert
    expect(res.feed).toEqual([]);
  });

  test("noUnauthenticated-3: 認証があれば、そのアカウントの投稿を応答に含める", async () => {
    // arrange
    const { client, loginAs } = await setupApiTest();
    const post = await createPost(await createNoUnauthenticatedMember());
    loginAs((await createAccount()).did);

    // act
    const res = await client.call(getPosts, {
      uris: [asAtUriString(post.uri)],
    });

    // assert
    expect(res.posts.map((p) => p.uri)).toEqual([post.uri]);
  });

  test("noUnauthenticated-4: そのアカウントのプロフィールは、認証がなくても応答に含める", async () => {
    // arrange
    const { client } = await setupApiTest();
    const member = await createNoUnauthenticatedMember();

    // act
    const res = await client.call(getProfiles, {
      actors: [asAtIdentifierString(member.did)],
    });

    // assert
    expect(res.profiles.map((profile) => profile.did)).toEqual([member.did]);
  });
});
