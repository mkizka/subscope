import { type SupportedCollection, validateRecord } from "@repo/common/utils";
import { schema } from "@repo/db";

import { fakeAtUri, fakeCid } from "../../values/fake.js";
import type { ActorContext } from "./context.js";

export type StrongRef = { uri: string; cid: string };

export const saveRecord = async (
  ctx: ActorContext,
  {
    createdAt = ctx.nextDate(),
    rkey,
    ...value
  }: {
    $type: SupportedCollection;
    createdAt?: Date;
    rkey?: string;
    [key: string]: unknown;
  },
) => {
  const record = {
    uri: fakeAtUri({
      did: ctx.actor.did,
      collection: value.$type,
      rkey,
    }).toString(),
    cid: fakeCid(),
    accountDid: ctx.actor.did,
    indexedAt: createdAt,
  };
  const json = { ...value, createdAt: createdAt.toISOString() };
  validateRecord(value.$type, { uri: record.uri, json });
  await ctx.db.insert(schema.records).values({ ...record, json });
  return { ...record, createdAt };
};
