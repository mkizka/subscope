import type { Did } from "@atproto/did";
import {
  type ThreadViewPost,
  threadViewPost,
} from "@repo/client/app/bsky/feed/defs";
import type * as AppBskyUnspeccedGetPostThreadV2 from "@repo/client/app/bsky/unspecced/getPostThreadV2";

import type { ResolvedAtUri } from "../../../domain/models/at-uri.js";
import {
  PostNotFoundError,
  type PostThreadService,
} from "../../service/feed/post-thread-service.js";

type ThreadItem = AppBskyUnspeccedGetPostThreadV2.ThreadItem;
type Sort = AppBskyUnspeccedGetPostThreadV2.$Params["sort"];

const MAX_PARENT_HEIGHT = 1000;

export class GetPostThreadV2UseCase {
  constructor(private readonly postThreadService: PostThreadService) {}

  async execute(params: {
    uri: ResolvedAtUri;
    above: boolean;
    below: number;
    branchingFactor: number;
    sort: Sort;
    viewerDid: Did | null;
  }): Promise<AppBskyUnspeccedGetPostThreadV2.$OutputBody> {
    const anchorUri = params.uri.getValue().toString();
    try {
      const { thread } = await this.postThreadService.build({
        uri: params.uri,
        depth: params.below,
        parentHeight: params.above ? MAX_PARENT_HEIGHT : 0,
        replyLimits: {},
        viewerDid: params.viewerDid,
      });
      if (!threadViewPost.matches(thread)) throw new Error("Unexpected thread");
      return {
        thread: this.flatten(thread, params),
        hasOtherReplies: false,
      };
    } catch (error) {
      if (!(error instanceof PostNotFoundError)) throw error;
      return {
        thread: [
          {
            uri: anchorUri,
            depth: 0,
            value: { $type: "app.bsky.unspecced.defs#threadItemNotFound" },
          },
        ],
        hasOtherReplies: false,
      };
    }
  }

  private flatten(
    anchor: ThreadViewPost,
    { sort, branchingFactor }: { sort: Sort; branchingFactor: number },
  ): ThreadItem[] {
    const items: ThreadItem[] = [];
    for (
      let p = anchor.parent, depth = -1;
      threadViewPost.matches(p);
      p = p.parent, depth--
    ) {
      items.unshift(this.toItem({ node: p, depth, moreReplies: 0 }));
    }
    const visit = (node: ThreadViewPost, depth: number) => {
      const replies = (node.replies ?? [])
        .filter((r) => threadViewPost.matches(r))
        .sort((a, b) => compareReplies(sort)(a.post, b.post))
        .slice(0, depth === 0 ? undefined : branchingFactor);
      const moreReplies = Math.max(
        (node.post.replyCount ?? 0) - replies.length,
        0,
      );
      items.push(this.toItem({ node, depth, moreReplies }));
      for (const reply of replies) visit(reply, depth + 1);
    };
    visit(anchor, 0);
    return items;
  }

  private toItem({
    node,
    depth,
    moreReplies,
  }: {
    node: ThreadViewPost;
    depth: number;
    moreReplies: number;
  }): ThreadItem {
    return {
      uri: node.post.uri,
      depth,
      value: {
        $type: "app.bsky.unspecced.defs#threadItemPost",
        post: node.post,
        moreParents: false,
        moreReplies,
        opThread: false,
        hiddenByThreadgate: false,
        mutedByViewer: false,
      },
    };
  }
}

const compareReplies =
  (sort: Sort) => (a: ThreadViewPost["post"], b: ThreadViewPost["post"]) => {
    if (sort === "oldest") return a.indexedAt.localeCompare(b.indexedAt);
    const likeDiff = (b.likeCount ?? 0) - (a.likeCount ?? 0);
    if (sort === "top" && likeDiff !== 0) return likeDiff;
    return b.indexedAt.localeCompare(a.indexedAt);
  };
