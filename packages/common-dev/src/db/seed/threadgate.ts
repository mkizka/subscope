import { AtUri } from "@atproto/syntax";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

export type ThreadgateRule =
  | {
      $type: `app.bsky.feed.threadgate#${"mention" | "following" | "follower"}Rule`;
    }
  | { $type: "app.bsky.feed.threadgate#listRule"; list: string };

export const threadgate = (
  ctx: ActorContext,
  { post, allow }: { post: StrongRef; allow: ThreadgateRule[] },
) =>
  saveRecord(ctx, {
    $type: "app.bsky.feed.threadgate",
    rkey: new AtUri(post.uri).rkey,
    post: post.uri,
    allow,
  });
