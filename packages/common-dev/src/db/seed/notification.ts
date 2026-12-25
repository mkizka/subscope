import { schema } from "@repo/db";

import type { Actor } from "./account.js";
import type { SeedContext } from "./context.js";
import type { StrongRef } from "./record.js";

export type NotificationValues = {
  reason: (typeof schema.notifications.$inferInsert)["reason"];
  record: StrongRef & { accountDid: string; createdAt: Date };
  subject?: StrongRef;
};

export const notification = async (
  ctx: SeedContext,
  {
    recipient,
    reason,
    record,
    subject,
  }: NotificationValues & { recipient: Actor },
) => {
  await ctx.db.insert(schema.notifications).values({
    recordUri: record.uri,
    recipientDid: recipient.did,
    authorDid: record.accountDid,
    reason,
    reasonSubject: subject?.uri,
    sortAt: record.createdAt,
  });
};
