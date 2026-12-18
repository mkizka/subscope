import type { Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import {
  type ThreadViewPost,
  threadViewPost,
} from "@repo/client/app/bsky/feed/defs";
import postRecord from "@repo/client/app/bsky/feed/post";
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
      const hiddenReplies = await this.postThreadService.findHiddenReplies(
        params.uri,
      );
      const isHidden = (reply: ThreadViewPost) =>
        hiddenReplies.has(reply.post.uri) &&
        reply.post.author.did !== params.viewerDid;
      return {
        thread: this.flatten(thread, { ...params, isHidden }),
        hasOtherReplies: (thread.replies ?? []).some(
          (r) => threadViewPost.matches(r) && isHidden(r),
        ),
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
    {
      sort,
      branchingFactor,
      viewerDid,
      isHidden,
    }: {
      sort: Sort;
      branchingFactor: number;
      viewerDid: Did | null;
      isHidden: (reply: ThreadViewPost) => boolean;
    },
  ): ThreadItem[] {
    const rootUri = postRecord.matches(anchor.post.record)
      ? anchor.post.record.reply?.root.uri
      : undefined;
    const opDid = rootUri ? new AtUri(rootUri).did : anchor.post.author.did;
    const compare = compareReplies({ sort, opDid, viewerDid });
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
        .filter((r) => !isHidden(r))
        .sort(compare)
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

type PostView = ThreadViewPost["post"];

const topSortValue = (node: ThreadViewPost) =>
  Math.log(3 + (node.post.likeCount ?? 0)) *
  (node.threadContext?.rootAuthorLike ? 1.45 : 1);

const compareReplies = ({
  sort,
  opDid,
  viewerDid,
}: {
  sort: Sort;
  opDid: string;
  viewerDid: Did | null;
}) => {
  const bumps = [
    (p: PostView) => p.author.did === opDid,
    (p: PostView) => p.author.did === viewerDid,
    (p: PostView) => !!p.author.viewer?.following,
  ];
  return (a: ThreadViewPost, b: ThreadViewPost) => {
    for (const bumped of bumps) {
      const [bumpA, bumpB] = [bumped(a.post), bumped(b.post)];
      if (bumpA && bumpB) break;
      if (bumpA !== bumpB) return bumpA ? -1 : 1;
    }
    if (sort === "oldest")
      return a.post.indexedAt.localeCompare(b.post.indexedAt);
    const topDiff = topSortValue(b) - topSortValue(a);
    if (sort === "top" && topDiff !== 0) return topDiff;
    return b.post.indexedAt.localeCompare(a.post.indexedAt);
  };
};
