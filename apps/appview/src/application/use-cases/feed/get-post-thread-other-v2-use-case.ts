import type { Did } from "@atproto/did";
import { threadViewPost } from "@repo/client/app/bsky/feed/defs";
import type * as AppBskyUnspeccedGetPostThreadOtherV2 from "@repo/client/app/bsky/unspecced/getPostThreadOtherV2";

import type { ResolvedAtUri } from "../../../domain/models/at-uri.js";
import {
  PostNotFoundError,
  type PostThreadService,
} from "../../service/feed/post-thread-service.js";

export class GetPostThreadOtherV2UseCase {
  constructor(private readonly postThreadService: PostThreadService) {}

  async execute(params: {
    uri: ResolvedAtUri;
    viewerDid: Did | null;
  }): Promise<AppBskyUnspeccedGetPostThreadOtherV2.$OutputBody> {
    const anchor = await this.postThreadService
      .build({ ...params, depth: 1, parentHeight: 0, replyLimits: {} })
      .then(({ thread }) => thread)
      .catch((error: unknown) => {
        if (error instanceof PostNotFoundError) return undefined;
        throw error;
      });
    if (!threadViewPost.matches(anchor)) return { thread: [] };

    const hiddenReplies = await this.postThreadService.findHiddenReplies(
      params.uri,
    );
    const thread = (anchor.replies ?? [])
      .filter((reply) => threadViewPost.matches(reply))
      .filter(
        (reply) =>
          hiddenReplies.has(reply.post.uri) &&
          reply.post.author.did !== params.viewerDid,
      )
      .sort((a, b) => b.post.indexedAt.localeCompare(a.post.indexedAt))
      .map((reply) => ({
        uri: reply.post.uri,
        depth: 1,
        value: {
          $type: "app.bsky.unspecced.defs#threadItemPost" as const,
          post: reply.post,
          moreParents: false,
          moreReplies: 0,
          opThread: false,
          hiddenByThreadgate: true,
          mutedByViewer: false,
        },
      }));
    return { thread };
  }
}
