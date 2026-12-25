import { schema } from "@repo/db";

import type { Actor } from "./account.js";
import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export const listItem = async (
  ctx: ActorContext,
  { list, subject }: { list: StrongRef; subject: Actor },
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.graph.listitem",
    list: list.uri,
    subject: subject.did,
  });
  await ctx.db.insert(schema.listItems).values({
    ...record,
    listUri: list.uri,
    subjectDid: subject.did,
  });
  return record;
};
