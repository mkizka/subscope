import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export const like = async (ctx: ActorContext, subject: StrongRef) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.like",
    subject: { uri: subject.uri, cid: subject.cid },
  });
  await ctx.db.insert(schema.likes).values({
    ...record,
    subjectUri: subject.uri,
    subjectCid: subject.cid,
  });
  return record;
};
