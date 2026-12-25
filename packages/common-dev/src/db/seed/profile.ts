import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord } from "./record.js";

export const profile = async (
  ctx: ActorContext,
  { displayName }: { displayName: string },
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.actor.profile",
    displayName,
  });
  await ctx.db.insert(schema.profiles).values({ ...record, displayName });
  return record;
};
