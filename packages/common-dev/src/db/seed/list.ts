import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { saveRecord } from "./record.js";

export type ListPurpose = "curatelist" | "modlist";

export const list = async (
  ctx: ActorContext,
  { name, purpose = "curatelist" }: { name: string; purpose?: ListPurpose },
) => {
  const value = { name, purpose: `app.bsky.graph.defs#${purpose}` };
  const record = await saveRecord(ctx, {
    $type: "app.bsky.graph.list",
    ...value,
  });
  await ctx.db.insert(schema.lists).values({ ...record, ...value });
  return { ...record, name };
};
