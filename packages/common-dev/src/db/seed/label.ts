import { schema } from "@repo/db";

import type { Actor } from "./account.js";
import type { SeedContext } from "./context.js";

export const label = async (
  ctx: SeedContext,
  { subject, val }: { subject: Actor; val: string },
) => {
  await ctx.db.insert(schema.labels).values({
    src: "did:plc:ar7c4by46qjdydhdevvrndac",
    uri: subject.did,
    val,
    accountDid: subject.did,
    cts: ctx.nextDate(),
  });
};
