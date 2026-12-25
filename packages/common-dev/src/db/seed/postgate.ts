import { AtUri } from "@atproto/syntax";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export type PostgateValues = {
  embeddingRules?: { $type: "app.bsky.feed.postgate#disableRule" }[];
  detachedEmbeddings?: StrongRef[];
};

export const postgate = (
  ctx: ActorContext,
  {
    post,
    embeddingRules,
    detachedEmbeddings,
  }: PostgateValues & { post: StrongRef },
) =>
  saveRecord(ctx, {
    $type: "app.bsky.feed.postgate",
    rkey: new AtUri(post.uri).rkey,
    post: post.uri,
    ...(embeddingRules && { embeddingRules }),
    ...(detachedEmbeddings && {
      detachedEmbeddingUris: detachedEmbeddings.map(({ uri }) => uri),
    }),
  });
