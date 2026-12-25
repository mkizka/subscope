import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export const profile = async (
  ctx: ActorContext,
  { pinnedPost }: { pinnedPost: StrongRef },
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.actor.profile",
    rkey: "self",
    pinnedPost: { uri: pinnedPost.uri, cid: pinnedPost.cid },
  });
  await ctx.db.insert(schema.profiles).values(record);
  return record;
};
