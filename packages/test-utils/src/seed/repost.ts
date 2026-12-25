import { schema } from "@repo/db";

import { testSetup } from "../setup.js";
import type { Actor } from "./account.js";
import { saveRecord, type StrongRef } from "./record.js";

const { db } = testSetup.ctx;

export const repost = async (actor: Actor, subject: StrongRef) => {
  const record = await saveRecord(actor, {
    $type: "app.bsky.feed.repost",
    subject: { uri: subject.uri, cid: subject.cid },
  });
  await db.insert(schema.reposts).values({
    ...record,
    subjectUri: subject.uri,
    subjectCid: subject.cid,
  });
  await db.insert(schema.feedItems).values({
    ...record,
    type: "repost",
    subjectUri: subject.uri,
    sortAt: record.createdAt,
  });
  return record;
};
