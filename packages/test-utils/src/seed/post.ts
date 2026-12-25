import { schema } from "@repo/db";

import { testSetup } from "../setup.js";
import type { Actor } from "./account.js";
import { saveRecord, type StrongRef } from "./record.js";

const { db } = testSetup.ctx;

export type ReplyParent = StrongRef & { root?: StrongRef };

export const post = async (
  actor: Actor,
  { text, createdAt }: { text: string; createdAt?: Date },
) => {
  const record = await saveRecord(actor, {
    $type: "app.bsky.feed.post",
    text,
    createdAt,
  });
  await db.insert(schema.posts).values({ ...record, text, langs: [] });
  await db.insert(schema.feedItems).values({
    ...record,
    type: "post",
    sortAt: record.createdAt,
  });
  return record;
};

export const reply = async (
  actor: Actor,
  { parent, text }: { parent: ReplyParent; text: string },
) => {
  const root = parent.root ?? parent;
  const record = await saveRecord(actor, {
    $type: "app.bsky.feed.post",
    text,
    reply: {
      root: { uri: root.uri, cid: root.cid },
      parent: { uri: parent.uri, cid: parent.cid },
    },
  });
  await db.insert(schema.posts).values({
    ...record,
    text,
    langs: [],
    replyRootUri: root.uri,
    replyRootCid: root.cid,
    replyParentUri: parent.uri,
    replyParentCid: parent.cid,
  });
  await db.insert(schema.feedItems).values({
    ...record,
    type: "post",
    sortAt: record.createdAt,
  });
  return { ...record, root };
};
