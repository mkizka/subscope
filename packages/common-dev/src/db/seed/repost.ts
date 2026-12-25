import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export const repost = async (ctx: ActorContext, subject: StrongRef) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.repost",
    subject: { uri: subject.uri, cid: subject.cid },
  });
  await ctx.db.insert(schema.reposts).values({
    ...record,
    subjectUri: subject.uri,
    subjectCid: subject.cid,
  });
  await ctx.db.insert(schema.feedItems).values({
    ...record,
    type: "repost",
    subjectUri: subject.uri,
    sortAt: record.createdAt,
  });
  return record;
};
