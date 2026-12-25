import { schema } from "@repo/db";

import type { Actor } from "./account.js";
import type { ActorContext } from "./context.js";
import { saveRecord } from "./record.js";

export const follow = async (ctx: ActorContext, subject: Actor) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.graph.follow",
    subject: subject.did,
  });
  await ctx.db
    .insert(schema.follows)
    .values({ ...record, subjectDid: subject.did });
  return record;
};
