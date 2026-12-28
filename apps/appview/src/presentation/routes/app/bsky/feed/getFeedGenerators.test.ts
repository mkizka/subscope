import { asAtUriString } from "@atproto/syntax";
import getFeedGenerators from "@repo/client/app/bsky/feed/getFeedGenerators";
import { test } from "@repo/common-dev/db";
import { describe, expect } from "vitest";

import { setupApiTest } from "../../../../../shared/api-test-utils.js";

describe("app.bsky.feed.getFeedGenerators", () => {
  test("getFeedGenerators-1: 指定したフィードジェネレーターをgeneratorViewで返す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.account("creator");
    const generator = await creator.generator("フィード");
    await creator.generator("指定しないフィード");

    // act
    const res = await client.call(getFeedGenerators, {
      feeds: [asAtUriString(generator.uri)],
    });

    // assert
    expect(res.feeds).toMatchObject([
      {
        uri: generator.uri,
        cid: generator.cid,
        did: generator.did,
        displayName: generator.displayName,
        creator: { did: creator.did },
      },
    ]);
  });

  test("getFeedGenerators-2: URIのDIDの代わりにハンドルでもフィードジェネレーターを指定できる", async ({
    db,
    seed,
  }) => {
    // arrange
    const { client } = await setupApiTest(db);
    const creator = await seed.account("creator");
    const generator = await creator.generator("フィード");

    // act
    const res = await client.call(getFeedGenerators, {
      feeds: [
        asAtUriString(generator.uri.replace(creator.did, creator.handle)),
      ],
    });

    // assert
    expect(res.feeds).toMatchObject([{ uri: generator.uri }]);
  });
});
