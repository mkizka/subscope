import getProfile from "@repo/client/app/bsky/actor/getProfile";
import { test } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.actor.getProfile", () => {
  test("getProfile-1: 指定したアカウントのprofileViewDetailedを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    await alice.profile({ displayName: "Alice" });
    await db.insert(schema.accountStats).values({
      accountDid: alice.did,
      followersCount: 1,
      followsCount: 2,
      postsCount: 3,
    });

    // act
    const res = await client.call(getProfile, { actor: alice.did });

    // assert
    expect(res).toMatchObject({
      did: alice.did,
      handle: alice.handle,
      displayName: "Alice",
      followersCount: 1,
      followsCount: 2,
      postsCount: 3,
    });
  });

  test("getProfile-2: 保存されていないアカウントには400を返す", async ({
    db,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);

    // act
    const promise = client.call(getProfile, { actor: "did:plc:notfound" });

    // assert
    await expect(promise).rejects.toMatchObject({ status: 400 });
  });

  test("getProfile-3: プロフィールレコードがなければ、DIDとハンドルだけを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");

    // act
    const res = await client.call(getProfile, { actor: alice.did });

    // assert
    expect(res).toMatchObject({
      did: alice.did,
      handle: alice.handle,
      followersCount: 0,
      followsCount: 0,
      postsCount: 0,
    });
    expect(res.displayName).toBeUndefined();
  });

  test("getProfile-4: テイクダウンされたアカウントと、状態が takendown か suspended のアカウントには、400とAccountTakedownを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const labeled = await seed.account("labeled");
    await seed.label(labeled, "!takedown");
    const takendown = await seed.account("takendown");
    await db
      .update(schema.accounts)
      .set({ status: "takendown" })
      .where(eq(schema.accounts.did, takendown.did));
    const suspended = await seed.account("suspended");
    await db
      .update(schema.accounts)
      .set({ status: "suspended" })
      .where(eq(schema.accounts.did, suspended.did));

    // act
    const promises = [labeled, takendown, suspended].map(({ did }) =>
      client.call(getProfile, { actor: did }),
    );

    // assert
    await Promise.all(
      promises.map((promise) =>
        expect(promise).rejects.toMatchObject({
          status: 400,
          error: "AccountTakedown",
        }),
      ),
    );
  });

  test("getProfile-5: 状態が deactivated のアカウントには、400とAccountDeactivatedを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    await db
      .update(schema.accounts)
      .set({ status: "deactivated" })
      .where(eq(schema.accounts.did, alice.did));

    // act
    const promise = client.call(getProfile, { actor: alice.did });

    // assert
    await expect(promise).rejects.toMatchObject({
      status: 400,
      error: "AccountDeactivated",
    });
  });

  test("getProfile-6: プロフィールのlinksが指すリンクを、その順にlinksで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const first = await alice.link("https://example.com/first");
    const second = await alice.link("https://example.com/second");
    await alice.profile({ links: [second, first] });

    // act
    const res = await client.call(getProfile, { actor: alice.did });

    // assert
    expect(res.links).toMatchObject([
      { uri: second.uri, cid: second.cid, url: "https://example.com/second" },
      { uri: first.uri, cid: first.cid, url: "https://example.com/first" },
    ]);
  });

  test("getProfile-7: 保存されていないリンクとテイクダウンされたリンクは、linksに含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const visible = await alice.link("https://example.com/visible");
    const takendown = await alice.link("https://example.com/hidden");
    await db.insert(schema.labels).values({
      src: "did:plc:ar7c4by46qjdydhdevvrndac",
      uri: takendown.uri,
      val: "!takedown",
      accountDid: alice.did,
      cts: new Date(),
    });
    const missing = {
      uri: `at://${alice.did}/app.bsky.actor.link/missing`,
      cid: fakeCid(),
    };
    await alice.profile({ links: [missing, takendown, visible] });

    // act
    const res = await client.call(getProfile, { actor: alice.did });

    // assert
    expect(res.links).toMatchObject([{ uri: visible.uri }]);
  });

  test("getProfile-8: 閲覧者がフォローしているフォロワーを、閲覧者がフォローした新しい順に最大5件、総数とともにviewer.knownFollowersで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const subject = await seed.account("subject");
    const known = [];
    for (const name of ["a", "b", "c", "d", "e", "f"]) {
      const follower = await seed.account(name);
      await follower.follow(subject);
      known.push(follower);
    }
    for (const follower of known.toReversed()) {
      await viewer.follow(follower);
    }
    loginAs(viewer.did);

    // act
    const res = await client.call(getProfile, { actor: subject.did });

    // assert
    expect(res.viewer?.knownFollowers?.count).toBe(6);
    expect(res.viewer?.knownFollowers?.followers.map((a) => a.did)).toEqual(
      known.slice(0, 5).map((a) => a.did),
    );
  });

  test("getProfile-9: 該当するフォロワーがいない場合、未ログインの場合、閲覧者自身の場合は、viewer.knownFollowersを含めない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client, loginAs } = await setupApiTest(db);
    const viewer = await seed.member("viewer");
    const subject = await seed.account("subject");
    const known = await seed.account("known");
    await viewer.follow(known);
    await known.follow(subject);
    const stranger = await seed.member("stranger");

    // act
    const anonymous = await client.call(getProfile, { actor: subject.did });
    loginAs(stranger.did);
    const noKnown = await client.call(getProfile, { actor: subject.did });
    loginAs(viewer.did);
    const self = await client.call(getProfile, { actor: viewer.did });

    // assert
    expect(anonymous.viewer?.knownFollowers).toBeUndefined();
    expect(noKnown.viewer?.knownFollowers).toBeUndefined();
    expect(self.viewer?.knownFollowers).toBeUndefined();
  });

  test("getProfile-10: プロフィールのpinnedPostを返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const post = await alice.post("固定する投稿");
    await alice.profile({ pinnedPost: post });

    // act
    const res = await client.call(getProfile, { actor: alice.did });

    // assert
    expect(res.pinnedPost).toEqual({ uri: post.uri, cid: post.cid });
  });

  test("image-1: アカウントのアイコンは、公式AppViewと同じ大きさの画像で返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");
    const avatarCid = fakeCid();
    await alice.profile({ avatarCid });

    // act
    const res = await client.call(getProfile, { actor: alice.did });

    // assert
    expect(res.avatar).toContain(`/img/avatar/plain/${alice.did}/${avatarCid}`);
  });

  test("getProfile-11: ハンドルは、大文字・小文字を区別せずに指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const alice = await seed.account("alice");

    // act
    const res = await client.call(getProfile, { actor: "Alice.test" });

    // assert
    expect(res).toMatchObject({ did: alice.did, handle: "alice.test" });
  });
});
