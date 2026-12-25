import getProfiles from "@repo/client/app/bsky/actor/getProfiles";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.actor.getProfiles", () => {
  test("getProfiles-1: DIDとハンドルのどちらでも指定でき、見つかったアカウントだけを指定した順に返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const bob = await seed.account("bob");
    const alice = await seed.account("alice");

    // act
    const res = await client.call(getProfiles, {
      actors: [alice.did, bob.handle, "notfound.test"],
    });

    // assert
    expect(res.profiles).toMatchObject([
      { did: alice.did },
      { did: bob.did, handle: bob.handle },
    ]);
  });

  test("getProfiles-2: getProfileと同じくviewer.knownFollowersを含める", async ({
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
    loginAs(viewer.did);

    // act
    const res = await client.call(getProfiles, { actors: [subject.did] });

    // assert
    expect(res.profiles[0]?.viewer?.knownFollowers).toMatchObject({
      count: 1,
      followers: [{ did: known.did }],
    });
  });
});
