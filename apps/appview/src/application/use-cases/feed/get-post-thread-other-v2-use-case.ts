import type { Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import { threadViewPost } from "@repo/client/app/bsky/feed/defs";
import type * as AppBskyUnspeccedGetPostThreadOtherV2 from "@repo/client/app/bsky/unspecced/getPostThreadOtherV2";
import { validateRecord } from "@repo/common/utils";

import type { ResolvedAtUri } from "../../../domain/models/at-uri.js";
import type { IPostQuery } from "../../interfaces/queries/post-query.js";
import type { IRecordQuery } from "../../interfaces/queries/record-query.js";
import {
  PostNotFoundError,
  type PostThreadService,
} from "../../service/feed/post-thread-service.js";
import { gateUri } from "../../utils/gate-uri.js";

export class GetPostThreadOtherV2UseCase {
  constructor(
    private readonly deps: {
      postThreadService: PostThreadService;
      postQuery: IPostQuery;
      recordQuery: IRecordQuery;
    },
  ) {}

  async execute(params: {
    uri: ResolvedAtUri;
    viewerDid: Did | null;
  }): Promise<AppBskyUnspeccedGetPostThreadOtherV2.$OutputBody> {
    const anchor = await this.deps.postThreadService
      .build({ ...params, depth: 1, parentHeight: 0, replyLimits: {} })
      .then(({ thread }) => thread)
      .catch((error: unknown) => {
        if (error instanceof PostNotFoundError) return undefined;
        throw error;
      });
    if (!threadViewPost.matches(anchor)) return { thread: [] };

    const hiddenReplies = await this.findHiddenReplies(params.uri);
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

  private async findHiddenReplies(anchorUri: ResolvedAtUri) {
    const [anchor] = await this.deps.postQuery.findByUris([
      anchorUri.getValue(),
    ]);
    if (!anchor) return new Set<string>();
    const rootUri = anchor.replyRootUri ?? anchor.uri;
    const [gate] = await this.deps.recordQuery.findRecords([
      new AtUri(gateUri(rootUri, "app.bsky.feed.threadgate")),
    ]);
    if (!gate) return new Set<string>();
    const { hiddenReplies } = validateRecord("app.bsky.feed.threadgate", gate);
    return new Set<string>(hiddenReplies);
  }
}
