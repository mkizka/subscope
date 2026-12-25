import { test } from "@repo/common-dev/db";
import { schema } from "@repo/db";
import { describe, expect } from "vitest";

import { setupJobTest } from "../shared/job-test-utils.js";

const src = "did:plc:ar7c4by46qjdydhdevvrndac";

describe("ラベルの保存", () => {
  test("label-1: 保存済みのアカウントと、そのレコードに付いたラベルを保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexLabel } = await setupJobTest(db);
    const account = await seed.account("account");
    const postUri = `at://${account.did}/app.bsky.feed.post/3l3qo2vuowo2b`;

    // act
    await indexLabel({
      src,
      uri: account.did,
      val: "!takedown",
      cts: "2026-01-01T00:00:00.000Z",
    });
    await indexLabel({
      src,
      uri: postUri,
      val: "porn",
      cts: "2026-01-01T00:00:00.000Z",
    });

    // assert
    const labels = await db.select().from(schema.labels);
    expect(labels).toEqual([
      expect.objectContaining({ uri: account.did, accountDid: account.did }),
      expect.objectContaining({ uri: postUri, accountDid: account.did }),
    ]);
  });

  test("label-2: 保存していないアカウントのラベルは保存しない", async ({
    db,
  }) => {
    // arrange
    const { indexLabel } = await setupJobTest(db);

    // act
    await indexLabel({
      src,
      uri: "did:plc:unknown",
      val: "!takedown",
      cts: "2026-01-01T00:00:00.000Z",
    });

    // assert
    const labels = await db.select().from(schema.labels);
    expect(labels).toHaveLength(0);
  });

  test("label-3: negがtrueのラベルを受け取ったら、同じラベルを削除する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { indexLabel } = await setupJobTest(db);
    const account = await seed.account("account");
    const label = { src, uri: account.did, val: "!takedown" };
    await db.insert(schema.labels).values({
      ...label,
      accountDid: account.did,
      cts: new Date("2026-01-01T00:00:00.000Z"),
    });

    // act
    await indexLabel({
      ...label,
      neg: true,
      cts: "2026-01-02T00:00:00.000Z",
    });

    // assert
    const labels = await db.select().from(schema.labels);
    expect(labels).toHaveLength(0);
  });

  test("label-4: メンバーと追跡アカウントに前から付いているラベルを取り寄せて保存する", async ({
    db,
    seed,
  }) => {
    // arrange
    const { syncAccountKind, labelFetcher } = await setupJobTest(db);
    const member = await seed.member("member");
    const followee = await seed.account("followee");
    await member.follow(followee);
    const other = await seed.account("other");
    const cts = "2026-01-01T00:00:00.000Z";
    for (const { did } of [member, followee, other]) {
      labelFetcher.add({ src, uri: did, val: "!takedown", cts });
    }

    // act
    for (const { did } of [member, followee, other]) {
      await syncAccountKind(did);
    }

    // assert
    const labels = await db.select().from(schema.labels);
    expect(labels.map((label) => label.uri).sort()).toEqual(
      [member.did, followee.did].sort(),
    );
  });
});
