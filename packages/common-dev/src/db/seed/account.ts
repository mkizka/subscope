import { schema } from "@repo/db";

import type { SeedContext } from "./context.js";
import type { InviteCode } from "./invite-code.js";

export type Actor = Awaited<ReturnType<typeof account>>;

export const account = async (
  ctx: SeedContext,
  { name, isAdmin }: { name: string; isAdmin?: boolean },
) => {
  const actor = {
    did: `did:plc:${name}`,
    handle: `${name.toLowerCase()}.test`,
  } as const;
  await ctx.db
    .insert(schema.accounts)
    .values({ ...actor, isAdmin, indexedAt: ctx.nextDate() });
  return actor;
};

export const member = async (
  ctx: SeedContext,
  {
    name,
    isAdmin,
    inviteCode,
  }: { name: string; isAdmin?: boolean; inviteCode?: InviteCode },
) => {
  const actor = await account(ctx, { name, isAdmin });
  await ctx.db.insert(schema.registrations).values({
    accountDid: actor.did,
    inviteCode: inviteCode?.code,
    createdAt: ctx.nextDate(),
  });
  return actor;
};
