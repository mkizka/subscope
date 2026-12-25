import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { selfLabels } from "./label.js";
import { saveRecord, type StrongRef } from "./record.js";

export type ReplyParent = StrongRef & { root?: StrongRef };

export type PostOptions = { createdAt?: Date; labels?: string[] };

export const post = async (
  ctx: ActorContext,
  { text, createdAt, labels }: PostOptions & { text: string },
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.post",
    text,
    ...(labels && { labels: selfLabels(labels) }),
    createdAt,
  });
  await ctx.db.insert(schema.posts).values({ ...record, text, langs: [] });
  await ctx.db.insert(schema.feedItems).values({
    ...record,
    type: "post",
    sortAt: record.createdAt,
  });
  return record;
};

export const reply = async (
  ctx: ActorContext,
  { parent, text }: { parent: ReplyParent; text: string },
) => {
  const root = parent.root ?? parent;
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.post",
    text,
    reply: {
      root: { uri: root.uri, cid: root.cid },
      parent: { uri: parent.uri, cid: parent.cid },
    },
  });
  await ctx.db.insert(schema.posts).values({
    ...record,
    text,
    langs: [],
    replyRootUri: root.uri,
    replyRootCid: root.cid,
    replyParentUri: parent.uri,
    replyParentCid: parent.cid,
  });
  await ctx.db.insert(schema.feedItems).values({
    ...record,
    type: "post",
    sortAt: record.createdAt,
  });
  return { ...record, root };
};

export const quote = async (
  ctx: ActorContext,
  { subject, text }: { subject: StrongRef; text: string },
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.post",
    text,
    embed: {
      $type: "app.bsky.embed.record",
      record: { uri: subject.uri, cid: subject.cid },
    },
  });
  await ctx.db.insert(schema.posts).values({ ...record, text, langs: [] });
  await ctx.db.insert(schema.postEmbedRecords).values({
    postUri: record.uri,
    uri: subject.uri,
    cid: subject.cid,
  });
  await ctx.db.insert(schema.feedItems).values({
    ...record,
    type: "post",
    sortAt: record.createdAt,
  });
  return record;
};
