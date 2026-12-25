import { schema } from "@repo/db";

import { testSetup } from "../setup.js";
import { nextDate } from "./clock.js";

const { db } = testSetup.ctx;

export type Actor = Awaited<ReturnType<typeof account>>;

export const account = async (name: string) => {
  const actor = {
    did: `did:plc:${name}`,
    handle: `${name}.test`,
  } as const;
  await db.insert(schema.accounts).values({ ...actor, indexedAt: nextDate() });
  return actor;
};

export const member = async (name: string) => {
  const actor = await account(name);
  await db
    .insert(schema.registrations)
    .values({ accountDid: actor.did, createdAt: nextDate() });
  return actor;
};
