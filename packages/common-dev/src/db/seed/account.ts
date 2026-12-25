import { schema } from "@repo/db";

import type { SeedContext } from "./context.js";

export type Actor = Awaited<ReturnType<typeof account>>;

export const account = async (ctx: SeedContext, name: string) => {
  const actor = {
    did: `did:plc:${name}`,
    handle: `${name}.test`,
  } as const;
  await ctx.db
    .insert(schema.accounts)
    .values({ ...actor, indexedAt: ctx.nextDate() });
  return actor;
};

export const member = async (ctx: SeedContext, name: string) => {
  const actor = await account(ctx, name);
  await ctx.db
    .insert(schema.registrations)
    .values({ accountDid: actor.did, createdAt: ctx.nextDate() });
  return actor;
};
