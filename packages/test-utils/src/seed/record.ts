import { fakeAtUri, fakeCid } from "@repo/common/test";
import { type SupportedCollection, validateRecord } from "@repo/common/utils";
import { schema } from "@repo/db";

import { testSetup } from "../setup.js";
import type { Actor } from "./account.js";
import { nextDate } from "./clock.js";

export type StrongRef = { uri: string; cid: string };

export const saveRecord = async (
  actor: Actor,
  {
    createdAt = nextDate(),
    ...value
  }: { $type: SupportedCollection; createdAt?: Date; [key: string]: unknown },
) => {
  const record = {
    uri: fakeAtUri({ did: actor.did, collection: value.$type }).toString(),
    cid: fakeCid(),
    accountDid: actor.did,
    indexedAt: createdAt,
  };
  const json = { ...value, createdAt: createdAt.toISOString() };
  validateRecord(value.$type, { uri: record.uri, json });
  await testSetup.ctx.db.insert(schema.records).values({ ...record, json });
  return { ...record, createdAt };
};
