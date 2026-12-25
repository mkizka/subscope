import { AtUri } from "@atproto/syntax";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export const threadgate = (
  ctx: ActorContext,
  { post, hiddenReplies }: { post: StrongRef; hiddenReplies: StrongRef[] },
) =>
  saveRecord(ctx, {
    $type: "app.bsky.feed.threadgate",
    rkey: new AtUri(post.uri).rkey,
    post: post.uri,
    hiddenReplies: hiddenReplies.map(({ uri }) => uri),
  });
