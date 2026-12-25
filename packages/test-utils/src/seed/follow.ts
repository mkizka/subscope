import { schema } from "@repo/db";

import { testSetup } from "../setup.js";
import type { Actor } from "./account.js";
import { saveRecord } from "./record.js";

export const follow = async (actor: Actor, subject: Actor) => {
  const record = await saveRecord(actor, {
    $type: "app.bsky.graph.follow",
    subject: subject.did,
  });
  await testSetup.ctx.db
    .insert(schema.follows)
    .values({ ...record, subjectDid: subject.did });
  return record;
};
