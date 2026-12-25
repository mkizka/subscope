import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { selfLabels } from "./label.js";
import { saveRecord } from "./record.js";

export type ProfileValues = { displayName?: string; labels?: string[] };

export const profile = async (
  ctx: ActorContext,
  { displayName, labels }: ProfileValues,
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.actor.profile",
    rkey: "self",
    ...(displayName && { displayName }),
    ...(labels && { labels: selfLabels(labels) }),
  });
  await ctx.db.insert(schema.profiles).values({ ...record, displayName });
  return record;
};
