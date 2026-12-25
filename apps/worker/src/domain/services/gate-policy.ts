import type { AtUri } from "@atproto/syntax";

import type { Gate } from "../gate.js";
import type { Origin } from "../origin.js";
import type { Post } from "../post.js";

export class GatePolicy {
  postgateSubject({ origin, post }: { origin: Origin; post: Post }) {
    return this.judgedUri({ origin, post, uri: post.quotedPostUri });
  }

  threadgateSubject({ origin, post }: { origin: Origin; post: Post }) {
    const rootUri = post.replyRoot?.uri;
    return rootUri?.collection === "app.bsky.feed.post"
      ? this.judgedUri({ origin, post, uri: rootUri })
      : null;
  }

  violatesThreadgate({
    reply,
    threadgate,
    rootPost,
    ownerFollowsReplier,
    replierFollowsOwner,
    replierIsListed,
  }: {
    reply: Post;
    threadgate: Gate;
    rootPost: Post | null;
    ownerFollowsReplier: boolean;
    replierFollowsOwner: boolean;
    replierIsListed: boolean;
  }) {
    const rules = threadgate.replyRules;
    if (!rules) {
      return false;
    }
    const has = (type: string) =>
      rules.some((rule) => rule.$type === `app.bsky.feed.threadgate#${type}`);
    const allowed =
      (has("mentionRule") &&
        !!rootPost?.mentionDids.includes(reply.accountDid)) ||
      (has("followingRule") && ownerFollowsReplier) ||
      (has("followerRule") && replierFollowsOwner) ||
      (has("listRule") && replierIsListed);
    return !allowed;
  }

  private judgedUri({
    origin,
    post,
    uri,
  }: {
    origin: Origin;
    post: Post;
    uri: AtUri | null;
  }) {
    return origin.judgesGateViolation && uri?.hostname !== post.accountDid
      ? uri
      : null;
  }
}
