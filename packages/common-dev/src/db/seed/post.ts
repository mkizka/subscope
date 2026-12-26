import { schema } from "@repo/db";

import { fakeCid } from "../../values/fake.js";
import type { ActorContext } from "./context.js";
import { selfLabels } from "./label.js";
import { saveRecord, type StrongRef } from "./record.js";

export type ReplyParent = StrongRef & { root?: StrongRef };

export type PostOptions = {
  createdAt?: Date;
  facets?: unknown[];
  labels?: string[];
  image?: { alt: string };
  video?: { alt: string };
};

const blob = (cid: string, mimeType: string) => ({
  $type: "blob",
  ref: { $link: cid },
  mimeType,
  size: 1000,
});

export const post = async (
  ctx: ActorContext,
  {
    text,
    createdAt,
    facets,
    labels,
    image,
    video,
  }: PostOptions & { text: string },
) => {
  const embedCid = fakeCid();
  const embed = image
    ? {
        $type: "app.bsky.embed.images",
        images: [{ image: blob(embedCid, "image/jpeg"), alt: image.alt }],
      }
    : video && {
        $type: "app.bsky.embed.video",
        video: blob(embedCid, "video/mp4"),
        alt: video.alt,
      };
  const record = await saveRecord(ctx, {
    $type: "app.bsky.feed.post",
    text,
    ...(facets && { facets }),
    ...(labels && { labels: selfLabels(labels) }),
    ...(embed && { embed }),
    createdAt,
  });
  await ctx.db.insert(schema.posts).values({ ...record, text, langs: [] });
  if (image) {
    await ctx.db.insert(schema.postEmbedImages).values({
      postUri: record.uri,
      cid: embedCid,
      position: 0,
      alt: image.alt,
    });
  }
  if (video) {
    await ctx.db.insert(schema.postEmbedVideos).values({
      postUri: record.uri,
      cid: embedCid,
      alt: video.alt,
    });
  }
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
