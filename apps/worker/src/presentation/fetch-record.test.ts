import assert from "node:assert";
import { once } from "node:events";
import { createServer } from "node:http";

import type { Did } from "@atproto/did";
import type { LexValue } from "@atproto/lex";
import type { RecordEvent } from "@atproto/tap";
import { asHandle } from "@repo/common/domain";
import type { SupportedCollection } from "@repo/common/utils";
import { test as base } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const bob: Did = "did:plc:bob";
const postUri = `at://${bob}/app.bsky.feed.post/post`;
const profileUri = `at://${bob}/app.bsky.actor.profile/self`;
const missingUri = "at://did:plc:carol/app.bsky.feed.post/missing";
const missingRootUri = "at://did:plc:dave/app.bsky.feed.post/root";

const refOf = (uri: string) => ({ uri, cid: fakeCid() });

const postOf = (value: object = {}) => ({
  $type: "app.bsky.feed.post" as const,
  text: "本文",
  createdAt: new Date().toISOString(),
  ...value,
});

const quoteOf = (uri: string) =>
  postOf({ embed: { $type: "app.bsky.embed.record", record: refOf(uri) } });

const replyOf = (uris: { parent: string; root: string }) =>
  postOf({ reply: { parent: refOf(uris.parent), root: refOf(uris.root) } });

const createEvent = (
  did: Did,
  {
    live = true,
    ...record
  }: {
    $type: SupportedCollection;
    live?: boolean;
    [key: string]: LexValue | undefined;
  },
): RecordEvent => ({
  id: 1,
  type: "record",
  action: "create",
  did,
  rev: "3aaaaaaaaaaaa",
  collection: record.$type,
  rkey: record.$type === "app.bsky.actor.profile" ? "self" : "123",
  cid: fakeCid(),
  record,
  live,
});

const startPds = async () => {
  let response: { status: number; body: object } | undefined;
  const server = createServer((_req, res) => {
    assert(response);
    res.writeHead(response.status, { "content-type": "application/json" });
    res.end(JSON.stringify(response.body));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(typeof address === "object" && address);
  return {
    url: new URL(`http://127.0.0.1:${address.port}`),
    close: () => server.close(),
    returnRecord: (uri: string, value: object) => {
      response = { status: 200, body: { ...refOf(uri), value } };
    },
    returnError: (status: number, body: { error: string; message: string }) => {
      response = { status, body };
    },
  };
};

const test = base.extend("jobTest", async ({ db }, { onCleanup }) => {
  const pds = await startPds();
  onCleanup(() => {
    pds.close();
  });
  const jobTest = await setupJobTest(db);
  jobTest.didResolver.setResolveResult(bob, {
    handle: asHandle("bob.test"),
    signingKey: "test-key",
    pds: pds.url,
  });
  return {
    ...jobTest,
    pds,
    fetchJobsOf: (uri: string) =>
      jobTest.jobScheduler
        .getFetchRecordJobs()
        .filter((job) => job.uri.toString() === uri),
    savedUris: async () =>
      (await db.select().from(schema.records)).map(({ uri }) => uri),
  };
});

describe("取得ジョブの実行", () => {
  test("fetchRecord-1: PDSにレコードがなければ、再試行せずに終える", async ({
    jobTest,
  }) => {
    // arrange
    jobTest.pds.returnError(400, {
      error: "RecordNotFound",
      message: "Could not locate record",
    });

    // act & assert
    await expect(
      jobTest.fetchRecord({ uri: postUri, depth: 0, live: false }),
    ).resolves.toBeUndefined();
  });

  test.for([
    { error: "InvalidRequest", message: `Could not find repo: ${bob}` },
    { error: "RepoNotFound", message: `Repo ${bob} not found` },
    { error: "RepoDeactivated", message: `Repo has been deactivated: ${bob}` },
    { error: "RepoTakendown", message: `Repo has been takendown: ${bob}` },
  ])(
    "fetchRecord-2: PDSにリポジトリがないか、停止・凍結されていれば、再試行せずに終える ($error)",
    async ({ error, message }, { jobTest }) => {
      // arrange
      jobTest.pds.returnError(400, { error, message });

      // act & assert
      await expect(
        jobTest.fetchRecord({ uri: postUri, depth: 0, live: false }),
      ).resolves.toBeUndefined();
    },
  );

  test("fetchRecord-3: DIDが登録されていなければ、再試行せずに終える", async ({
    jobTest,
  }) => {
    // arrange
    jobTest.didResolver.clear();

    // act & assert
    await expect(
      jobTest.fetchRecord({ uri: postUri, depth: 0, live: false }),
    ).resolves.toBeUndefined();
  });

  test("fetchRecord-4: それ以外の失敗では再試行する", async ({ jobTest }) => {
    // arrange
    jobTest.pds.returnError(502, {
      error: "UpstreamFailure",
      message: "Bad Gateway",
    });

    // act & assert
    await expect(
      jobTest.fetchRecord({ uri: postUri, depth: 0, live: false }),
    ).rejects.toThrow("Bad Gateway");
  });

  test.for([
    { name: "1つ先", depth: 0, expected: [{ live: true, depth: 1 }] },
    { name: "2つ先", depth: 1, expected: [] },
  ])(
    "fetchRecord-6: 取得したレコードからさらに取得するのは、2つ先までにする ($nameのレコード)",
    async ({ depth, expected }, { jobTest }) => {
      // arrange
      jobTest.pds.returnRecord(postUri, quoteOf(missingUri));

      // act
      await jobTest.fetchRecord({ uri: postUri, depth, live: true });

      // assert
      expect(await jobTest.savedUris()).toEqual([postUri]);
      expect(jobTest.fetchJobsOf(missingUri)).toMatchObject(expected);
    },
  );

  test("fetchRecord-8: PDSから取得したプロフィールが指す固定投稿は取得しない", async ({
    jobTest,
  }) => {
    // arrange
    jobTest.pds.returnRecord(profileUri, {
      $type: "app.bsky.actor.profile",
      pinnedPost: refOf(postUri),
    });

    // act
    await jobTest.fetchRecord({ uri: profileUri, depth: 0, live: false });

    // assert
    expect(await jobTest.savedUris()).toEqual([profileUri]);
    expect(jobTest.fetchJobsOf(postUri)).toEqual([]);
  });

  test("index-22: PDSから取得した投稿の返信先と起点は取得しない", async ({
    jobTest,
  }) => {
    // arrange
    jobTest.pds.returnRecord(
      postUri,
      replyOf({ parent: missingUri, root: missingRootUri }),
    );

    // act
    await jobTest.fetchRecord({ uri: postUri, depth: 0, live: false });

    // assert
    expect(await jobTest.savedUris()).toEqual([postUri]);
    expect(jobTest.fetchJobsOf(missingUri)).toEqual([]);
    expect(jobTest.fetchJobsOf(missingRootUri)).toEqual([]);
  });

  test("作者のハンドルもプロフィールも保存していない場合、DIDの解決とプロフィールの取得ジョブを積む", async ({
    jobTest,
  }) => {
    // arrange
    jobTest.pds.returnRecord(postUri, postOf());

    // act
    await jobTest.fetchRecord({ uri: postUri, depth: 0, live: false });

    // assert
    expect(jobTest.jobScheduler.getResolveDidJobs()).toEqual([
      { did: bob, live: false },
    ]);
    expect(jobTest.fetchJobsOf(profileUri)).toMatchObject([
      { live: false, depth: 0 },
    ]);
  });

  test("作者のハンドルとプロフィールを保存済みの場合、どちらのジョブも積まない", async ({
    jobTest,
    seed,
  }) => {
    // arrange
    await (await seed.account("bob")).profile({ displayName: "Bob" });
    jobTest.pds.returnRecord(postUri, postOf());

    // act
    await jobTest.fetchRecord({ uri: postUri, depth: 0, live: false });

    // assert
    expect(await jobTest.savedUris()).toContain(postUri);
    expect(jobTest.jobScheduler.getResolveDidJobs()).toEqual([]);
    expect(jobTest.jobScheduler.getFetchRecordJobs()).toEqual([]);
  });
});

describe("受け取ったレコードからの取得", () => {
  test("fetchRecord-5: 保存済みのレコードは取得しない", async ({
    jobTest,
    seed,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const carol = await seed.account("carol");
    const saved = await carol.post("保存済みの投稿");

    // act
    await jobTest.indexCommit(createEvent(alice.did, quoteOf(saved.uri)));

    // assert
    expect(await jobTest.savedUris()).toHaveLength(2);
    expect(jobTest.fetchJobsOf(saved.uri)).toEqual([]);
  });

  test("fetchRecord-9: サポートしないコレクションのレコードは取得しない", async ({
    jobTest,
    seed,
  }) => {
    // arrange
    const alice = await seed.member("alice");
    const uri = `at://${bob}/community.blacksky.assembly.conversation/missing`;

    // act
    await jobTest.indexCommit(
      createEvent(alice.did, {
        $type: "app.bsky.feed.repost",
        subject: refOf(uri),
        createdAt: new Date().toISOString(),
      }),
    );

    // assert
    expect(await jobTest.savedUris()).toHaveLength(1);
    expect(jobTest.fetchJobsOf(uri)).toEqual([]);
  });

  test("fetchRecord-10: 取得したレコードが保存できないものなら、再試行せずに終える", async ({
    jobTest,
  }) => {
    // arrange
    jobTest.pds.returnRecord(
      postUri,
      quoteOf(`at://did:plc:carol/app.bsky.feed.post/${"a".repeat(256)}`),
    );

    // act & assert
    await expect(
      jobTest.fetchRecord({ uri: postUri, depth: 0, live: false }),
    ).resolves.toBeUndefined();
    expect(await jobTest.savedUris()).toEqual([]);
  });

  test.for([
    { name: "保存していない", saved: false },
    { name: "保存している", saved: true },
  ])(
    "fetchRecord-7: TapかJetstreamから受け取ったプロフィールが指す固定投稿を、保存していなければ取得する ($name)",
    async ({ saved }, { jobTest, seed }) => {
      // arrange
      const alice = await seed.member("alice");
      const pinnedUri = saved
        ? (await alice.post("固定投稿")).uri
        : `at://${alice.did}/app.bsky.feed.post/pinned`;

      // act
      await jobTest.indexCommit(
        createEvent(alice.did, {
          $type: "app.bsky.actor.profile",
          live: false,
          pinnedPost: refOf(pinnedUri),
        }),
      );

      // assert
      expect(await jobTest.savedUris()).toContain(
        `at://${alice.did}/app.bsky.actor.profile/self`,
      );
      expect(jobTest.fetchJobsOf(pinnedUri)).toMatchObject(
        saved ? [] : [{ live: false, depth: 0 }],
      );
    },
  );

  test("index-18: 保存した返信の返信先と起点の投稿は、保存していなければPDSから取得する", async ({
    jobTest,
    seed,
  }) => {
    // arrange
    const alice = await seed.member("alice");

    // act
    await jobTest.indexCommit(
      createEvent(
        alice.did,
        replyOf({ parent: missingUri, root: missingRootUri }),
      ),
    );

    // assert
    const expected = [{ live: true, depth: 0 }];
    expect(jobTest.fetchJobsOf(missingUri)).toMatchObject(expected);
    expect(jobTest.fetchJobsOf(missingRootUri)).toMatchObject(expected);
  });

  test.for([
    { name: "29日前のいいね", days: 29, expected: [{ live: false, depth: 0 }] },
    { name: "31日前のいいね", days: 31, expected: [] },
  ])(
    "index-20: メンバーが直近30日にいいねした投稿は、保存していなければPDSから取得する ($name)",
    async ({ days, expected }, { jobTest, seed }) => {
      // arrange
      const alice = await seed.member("alice");

      // act
      await jobTest.indexCommit(
        createEvent(alice.did, {
          $type: "app.bsky.feed.like",
          subject: refOf(missingUri),
          createdAt: new Date(Date.now() - days * DAY_MS).toISOString(),
          live: false,
        }),
      );

      // assert
      expect(await jobTest.savedUris()).toHaveLength(1);
      expect(jobTest.fetchJobsOf(missingUri)).toMatchObject(expected);
    },
  );
});
