import { schema } from "@repo/db";

import type { SeedContext } from "./context.js";

export type InviteCode = Awaited<ReturnType<typeof inviteCode>>;

export const inviteCode = async (
  ctx: SeedContext,
  { code, usedAt }: { code: string; usedAt?: Date },
) => {
  const createdAt = ctx.nextDate();
  const row = {
    code,
    expiresAt: new Date(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000),
    usedAt,
    createdAt,
  };
  await ctx.db.insert(schema.inviteCodes).values(row);
  return row;
};
