import { schema } from "@repo/db";

import type { Actor } from "./account.js";
import type { SeedContext } from "./context.js";

export type LabelSubject = Actor | { uri: string; accountDid: string };

export const label = async (
  ctx: SeedContext,
  {
    subject,
    val,
    src = "did:plc:ar7c4by46qjdydhdevvrndac",
  }: { subject: LabelSubject; val: string; src?: string },
) => {
  const target =
    "uri" in subject ? subject : { uri: subject.did, accountDid: subject.did };
  const row = {
    src,
    uri: target.uri,
    val,
    accountDid: target.accountDid,
    cts: ctx.nextDate(),
  };
  await ctx.db.insert(schema.labels).values(row);
  return row;
};

export const selfLabels = (vals: string[]) => ({
  $type: "com.atproto.label.defs#selfLabels",
  values: vals.map((val) => ({ val })),
});
