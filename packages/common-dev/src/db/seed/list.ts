import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord } from "./record.js";

export const list = async (ctx: ActorContext, name: string) => {
  const purpose = "app.bsky.graph.defs#curatelist";
  const record = await saveRecord(ctx, {
    $type: "app.bsky.graph.list",
    purpose,
    name,
  });
  await ctx.db.insert(schema.lists).values({ ...record, purpose, name });
  return record;
};
