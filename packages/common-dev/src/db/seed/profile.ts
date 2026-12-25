import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export type ProfileValues = { displayName?: string; pinnedPost?: StrongRef };

export const profile = async (
  ctx: ActorContext,
  { displayName, pinnedPost }: ProfileValues,
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.actor.profile",
    rkey: "self",
    ...(displayName && { displayName }),
    ...(pinnedPost && {
      pinnedPost: { uri: pinnedPost.uri, cid: pinnedPost.cid },
    }),
  });
  await ctx.db.insert(schema.profiles).values({ ...record, displayName });
  return record;
};
