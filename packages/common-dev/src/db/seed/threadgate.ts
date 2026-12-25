import { AtUri } from "@atproto/syntax";

import type { ActorContext } from "./context.js";
import { saveRecord, type StrongRef } from "./record.js";

type ThreadgateRule =
  | {
      $type: `app.bsky.feed.threadgate#${"mention" | "following" | "follower"}Rule`;
    }
  | { $type: "app.bsky.feed.threadgate#listRule"; list: string };

export type ThreadgateOptions = {
  allow?: ThreadgateRule[];
  hiddenReplies?: StrongRef[];
};

export const threadgate = (
  ctx: ActorContext,
  { post, allow, hiddenReplies }: ThreadgateOptions & { post: StrongRef },
) =>
  saveRecord(ctx, {
    $type: "app.bsky.feed.threadgate",
    rkey: new AtUri(post.uri).rkey,
    post: post.uri,
    ...(allow && { allow }),
    ...(hiddenReplies && {
      hiddenReplies: hiddenReplies.map(({ uri }) => uri),
    }),
  });
