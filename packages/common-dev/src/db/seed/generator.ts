import { schema } from "@repo/db";

import { fakeDid } from "../../values/fake.js";
import type { ActorContext } from "./context.js";
import { saveRecord } from "./record.js";

export const generator = async (ctx: ActorContext, displayName: string) => {
  const did = fakeDid();
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.generator",
    did,
    displayName,
  });
  await ctx.db
    .insert(schema.generators)
    .values({ ...record, did, displayName });
  return { ...record, did, displayName };
};
