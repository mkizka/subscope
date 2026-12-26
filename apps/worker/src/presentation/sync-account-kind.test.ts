import type { Did } from "@atproto/did";
import type { RecordEvent } from "@atproto/tap";
import type { DatabaseClient } from "@repo/common/interface";
import { test } from "@repo/common-dev/db";
import { fakeCid } from "@repo/common-dev/fake";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

let revCount = 0;
const nextRev = () => String(++revCount).padStart(13, "0");

const rkeyOf = (subjectDid: string) => subjectDid.replaceAll(":", "-");

const followEvent = (accountDid: Did, subjectDid: Did): RecordEvent => ({
  id: 1,
  type: "record",
  action: "create",
  did: accountDid,
  rev: nextRev(),
  collection: "app.bsky.graph.follow",
  rkey: rkeyOf(subjectDid),
  cid: fakeCid(),
  record: {
    $type: "app.bsky.graph.follow",
    subject: subjectDid,
    createdAt: new Date().toISOString(),
  },
  live: true,
});

describe("Tapへの追加", () => {
  test("tap-11: 登録されたアカウントをTapに追加する", async ({ db, seed }) => {
    // arrange
    const { syncAccountKind, tapClient } = await setupJobTest(db);
    const member = await seed.member("member");

    // act
    await syncAccountKind(member.did);

    // assert
    expect(tapClient.getAddedDids()).toEqual([member.did]);
  });

  test("tap-12: メンバーがフォローしたアカウントはTapに追加しない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit, runSyncAccountKindJobs, tapClient } =
      await setupJobTest(db);
    const member = await seed.member("member");
    const followee = await seed.account("followee");

    // act
    await indexCommit(followEvent(member.did, followee.did));
    await runSyncAccountKindJobs();

    // assert
    expect(tapClient.getAddedDids()).not.toContain(followee.did);
  });

  test("tap-13: 登録を解除されたアカウントをTapから外す", async ({
    db,
    seed,
  }) => {
    // arrange
    const { syncAccountKind, tapClient } = await setupJobTest(db);
    const member = await seed.member("member");
    await syncAccountKind(member.did);
    await db
      .delete(schema.registrations)
      .where(eq(schema.registrations.accountDid, member.did));

    // act
    await syncAccountKind(member.did);

    // assert
    expect(tapClient.getAddedDids()).toEqual([]);
  });
});

describe("バックフィルの状態の確認", () => {
  const findBackfillStatus = async (db: DatabaseClient, did: Did) => {
    const [account] = await db
      .select({ backfillStatus: schema.accounts.backfillStatus })
      .from(schema.accounts)
      .where(eq(schema.accounts.did, did));
    return account?.backfillStatus;
  };

  test("backfill-1: Tapに追加したアカウントのバックフィルの状態を確認する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { syncAccountKind, runCheckBackfillJobs } = await setupJobTest(db);
    const member = await seed.member("member");

    // act
    await syncAccountKind(member.did);
    await runCheckBackfillJobs();

    // assert
    expect(await findBackfillStatus(db, member.did)).toBe("completed");
  });

  test("backfill-2: Tapの状態を、エラー・同期中・完了のどれかに分けて保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { checkBackfill, tapClient } = await setupJobTest(db);
    const expected = {
      error: "error",
      pending: "inProgress",
      desynchronized: "inProgress",
      resyncing: "inProgress",
      active: "completed",
      takendown: "completed",
      suspended: "completed",
      deactivated: "completed",
    };
    const actual: Record<string, string | null | undefined> = {};

    // act
    for (const state of Object.keys(expected)) {
      const member = await seed.member(state);
      tapClient.setRepoState(member.did, state);
      await checkBackfill(member.did);
      actual[state] = await findBackfillStatus(db, member.did);
    }

    // assert
    expect(actual).toEqual(expected);
  });

  test("backfill-3: 完了でなければ、間隔を伸ばしながら確認を続ける", async ({
    db,
    seed,
  }) => {
    // arrange
    const { checkBackfill, tapClient, jobScheduler } = await setupJobTest(db);
    const { did } = await seed.member("member");

    // act
    tapClient.setRepoState(did, "pending");
    await checkBackfill(did, 1);
    const jobsWhileInProgress = [...jobScheduler.getCheckBackfillJobs()];
    jobScheduler.clear();
    tapClient.setRepoState(did, "active");
    await checkBackfill(did, 2);

    // assert
    expect(jobsWhileInProgress).toEqual([{ did, attempt: 2 }]);
    expect(jobScheduler.getCheckBackfillJobs()).toEqual([]);
  });

  test("backfill-4: メンバーでなくなったアカウントは確認しない", async ({
    db,
    seed,
  }) => {
    // arrange
    const { checkBackfill, jobScheduler } = await setupJobTest(db);
    const account = await seed.account("account");

    // act
    await checkBackfill(account.did);

    // assert
    expect(await findBackfillStatus(db, account.did)).toBeNull();
    expect(jobScheduler.getCheckBackfillJobs()).toEqual([]);
  });

  test("backfill-6: リレーが削除済みと答えるエラーのアカウントは、Tapから外して完了とし、確認を止める", async ({
    db,
    seed,
  }) => {
    // arrange
    const { checkBackfill, tapClient, repoStatusFetcher, jobScheduler } =
      await setupJobTest(db);
    const { did } = await seed.member("member");
    await tapClient.addRepo(did);
    tapClient.setRepoState(did, "error");
    repoStatusFetcher.setDeleted(did);

    // act
    await checkBackfill(did, 1);

    // assert
    expect(await findBackfillStatus(db, did)).toBe("completed");
    expect(tapClient.getAddedDids()).toEqual([]);
    expect(jobScheduler.getCheckBackfillJobs()).toEqual([]);
  });

  test("backfill-5: 起動時に、状態をまだ確認していないメンバーを確認する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexCommit, scheduleBackfillChecks, jobScheduler } =
      await setupJobTest(db);
    const member = await seed.member("member");
    const followee = await seed.account("followee");
    await indexCommit(followEvent(member.did, followee.did));
    const completedMember = await seed.member("completed");
    await db
      .update(schema.accounts)
      .set({ backfillStatus: "completed" })
      .where(eq(schema.accounts.did, completedMember.did));
    jobScheduler.clear();

    // act
    await scheduleBackfillChecks();

    // assert
    const dids = jobScheduler.getCheckBackfillJobs().map((job) => job.did);
    expect(dids).toEqual([member.did]);
  });
});
