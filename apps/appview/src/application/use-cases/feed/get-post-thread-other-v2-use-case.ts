import type { Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import { threadViewPost } from "@repo/client/app/bsky/feed/defs";
import postRecord from "@repo/client/app/bsky/feed/post";
import type * as AppBskyUnspeccedGetPostThreadOtherV2 from "@repo/client/app/bsky/unspecced/getPostThreadOtherV2";
import { validateRecord } from "@repo/common/utils";

import type { ResolvedAtUri } from "../../../domain/models/at-uri.js";
import type { IRecordQuery } from "../../interfaces/queries/record-query.js";
import {
  PostNotFoundError,
  type PostThreadService,
} from "../../service/feed/post-thread-service.js";
import { gateUri } from "../../utils/gate-uri.js";

export class GetPostThreadOtherV2UseCase {
  constructor(
    private readonly postThreadService: PostThreadService,
    private readonly recordQuery: IRecordQuery,
  ) {}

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

    const rootUri =
      (postRecord.matches(anchor.post.record)
        ? anchor.post.record.reply?.root.uri
        : undefined) ?? anchor.post.uri;
    const hiddenReplies = await this.findHiddenReplies(rootUri);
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

  private async findHiddenReplies(rootUri: string) {
    const [gate] = await this.recordQuery.findRecords([
      new AtUri(gateUri(rootUri, "app.bsky.feed.threadgate")),
    ]);
    if (!gate) return new Set<string>();
    const { hiddenReplies } = validateRecord("app.bsky.feed.threadgate", gate);
    return new Set<string>(hiddenReplies);
  }
}
