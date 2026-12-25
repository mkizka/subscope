import { schema } from "@repo/db";

import type { ActorContext } from "./context.js";
import { selfLabels } from "./label.js";
import { saveRecord, type StrongRef } from "./record.js";

export type ProfileValues = {
  displayName?: string;
  avatarCid?: string;
  links?: StrongRef[];
  pinnedPost?: StrongRef;
  labels?: string[];
};

export const profile = async (
  ctx: ActorContext,
  { displayName, avatarCid, links, pinnedPost, labels }: ProfileValues,
) => {
  const record = await saveRecord(ctx, {
    $type: "app.bsky.actor.profile",
    rkey: "self",
    ...(displayName && { displayName }),
    ...(avatarCid && {
      avatar: {
        $type: "blob",
        ref: { $link: avatarCid },
        mimeType: "image/jpeg",
        size: 1000,
      },
    }),
    ...(links && { links: links.map(({ uri, cid }) => ({ uri, cid })) }),
    ...(pinnedPost && {
      pinnedPost: { uri: pinnedPost.uri, cid: pinnedPost.cid },
    }),
    ...(labels && { labels: selfLabels(labels) }),
  });
  await ctx.db
    .insert(schema.profiles)
    .values({ ...record, displayName, avatarCid });
  return record;
};
