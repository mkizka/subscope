import type { Did } from "@atproto/did";
import type { $Typed } from "@atproto/lex";
import { AtUri } from "@atproto/syntax";
import type * as AppBskyFeedDefs from "@repo/client/app/bsky/feed/defs";
import type * as AppBskyFeedGetPostThread from "@repo/client/app/bsky/feed/getPostThread";
import { validateRecord } from "@repo/common/utils";

import type { PostDto } from "../../../application/dto/post-dto.js";
import type { ResolvedAtUri } from "../../../domain/models/at-uri.js";
import type { ILikeQuery } from "../../interfaces/queries/like-query.js";
import type { IPostQuery } from "../../interfaces/queries/post-query.js";
import type { IRecordQuery } from "../../interfaces/queries/record-query.js";
import { gateUri } from "../../utils/gate-uri.js";
import type { PostViews } from "../../views/post-views.js";
import type { ViewContextFactory } from "../../views/view-context.js";

type ThreadViewPost = $Typed<AppBskyFeedDefs.ThreadViewPost>;

const DEFAULT_REPLY_LIMITS = { direct: 20, nested: 20 };

export class PostNotFoundError extends Error {
  constructor(uri: AtUri) {
    super(`Post not found: ${uri.toString()}`);
    this.name = "NotFound";
  }
}

export class PostThreadService {
  constructor(
    private readonly deps: {
      postQuery: IPostQuery;
      recordQuery: IRecordQuery;
      likeQuery: ILikeQuery;
      viewContextFactory: ViewContextFactory;
      postViews: PostViews;
    },
  ) {}

  async findHiddenReplies(anchorUri: ResolvedAtUri) {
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

  async findOpThread(anchorUri: ResolvedAtUri) {
    const [anchor] = await this.deps.postQuery.findByUris([
      anchorUri.getValue(),
    ]);
    if (!anchor) return [];
    return this.deps.postQuery.findOpThread(anchor.replyRootUri ?? anchor.uri);
  }

  async build(params: {
    uri: ResolvedAtUri;
    depth: number;
    parentHeight: number;
    replyLimits?: { direct?: number; nested?: number };
    viewerDid: Did | null;
  }): Promise<AppBskyFeedGetPostThread.$OutputBody> {
    // 1. ターゲット投稿を取得
    const [targetPost] = await this.deps.postQuery.findByUris([
      params.uri.getValue(),
    ]);
    if (!targetPost) {
      throw new PostNotFoundError(params.uri.getValue());
    }

    // 2. スレッド全体の構造を収集
    const depth = targetPost.violatesThreadgate ? 0 : params.depth;
    const threadData = await this.collectThreadData({
      targetPost,
      parentHeight: targetPost.violatesThreadgate ? 0 : params.parentHeight,
      replyDepth: depth,
      replyLimits: params.replyLimits ?? DEFAULT_REPLY_LIMITS,
    });

    // 3. すべての投稿のPostViewとスレッド主のいいねを一括取得
    const nodeMap = await this.hydrateNodeMap({
      targetPost,
      uris: threadData.allPostUris,
      viewerDid: params.viewerDid,
    });

    // 4. ターゲット投稿を確認
    const targetNode = nodeMap.get(targetPost.uri);
    if (!targetNode) {
      throw new PostNotFoundError(params.uri.getValue());
    }

    // 5. スレッド構造を構築して返す
    return {
      thread: this.buildThreadStructure({
        targetPost,
        targetNode,
        parentPosts: threadData.parentPosts,
        replyDepth: depth,
        nodeMap,
        replyTree: threadData.replyTree,
      }),
    };
  }

  private async collectThreadData(params: {
    targetPost: PostDto;
    parentHeight: number;
    replyDepth: number;
    replyLimits: { direct?: number; nested?: number };
  }): Promise<{
    parentPosts: PostDto[];
    allPostUris: Set<string>;
    replyTree: Map<string, PostDto[]>;
  }> {
    const { targetPost, parentHeight, replyDepth, replyLimits } = params;

    const parentPosts = await this.collectParentChain(targetPost, parentHeight);
    const replyTree = new Map<string, PostDto[]>();
    await this.collectReplyTree({
      post: targetPost,
      remainingDepth: replyDepth,
      limits: replyLimits,
      structure: replyTree,
      isAnchor: true,
    });

    const allPostUris = this.aggregateAllUris({
      targetPost,
      parentPosts,
      replyTree,
    });

    return { parentPosts, allPostUris, replyTree };
  }

  private async hydrateNodeMap({
    targetPost,
    uris,
    viewerDid,
  }: {
    targetPost: PostDto;
    uris: Set<string>;
    viewerDid: Did | null;
  }): Promise<Map<string, ThreadViewPost>> {
    const ctx = this.deps.viewContextFactory.create({ viewerDid });
    const [views, rootAuthorLikes] = await Promise.all([
      Promise.all(
        Array.from(uris, (uri) => this.deps.postViews.postView(uri, ctx)),
      ),
      this.deps.likeQuery.findAccountLikes({
        accountDid: new AtUri(targetPost.replyRootUri ?? targetPost.uri).did,
        subjectUris: Array.from(uris, (uri) => new AtUri(uri)),
      }),
    ]);
    const likeMap = new Map(
      rootAuthorLikes.map((like) => [like.subjectUri, like.uri]),
    );
    return new Map(
      views
        .filter((view) => view !== undefined)
        .map((view) => [
          view.uri,
          {
            $type: "app.bsky.feed.defs#threadViewPost",
            post: view,
            threadContext: { rootAuthorLike: likeMap.get(view.uri) },
          },
        ]),
    );
  }

  private buildThreadStructure({
    targetPost,
    targetNode,
    parentPosts,
    replyDepth,
    nodeMap,
    replyTree,
  }: {
    targetPost: PostDto;
    targetNode: ThreadViewPost;
    parentPosts: PostDto[];
    replyDepth: number;
    nodeMap: Map<string, ThreadViewPost>;
    replyTree: Map<string, PostDto[]>;
  }): ThreadViewPost {
    const parentThread = this.buildParentThread(parentPosts, nodeMap);
    const replyThreads = this.buildReplyThreads({
      post: targetPost,
      remainingDepth: replyDepth,
      nodeMap,
      replyTree,
    });

    return {
      ...targetNode,
      parent: parentThread,
      replies: replyThreads,
    };
  }

  private async collectParentChain(
    post: PostDto,
    remainingHeight: number,
  ): Promise<PostDto[]> {
    if (!post.replyParentUri || remainingHeight <= 0) {
      return [];
    }

    const [parentPost] = await this.deps.postQuery.findByUris([
      new AtUri(post.replyParentUri),
    ]);
    if (!parentPost) {
      return [];
    }

    const ancestorPosts = await this.collectParentChain(
      parentPost,
      remainingHeight - 1,
    );

    return [parentPost, ...ancestorPosts];
  }

  // 各リプライについてリプライのuriをキーとし、リプライへのリプライの配列を値とするMapを返す
  // buildReplyThreadsでリプライスレッドを再構築する際に使用する
  private async collectReplyTree({
    post,
    remainingDepth,
    limits,
    structure,
    isAnchor,
  }: {
    post: PostDto;
    remainingDepth: number;
    limits: { direct?: number; nested?: number };
    structure: Map<string, PostDto[]>;
    isAnchor: boolean;
  }): Promise<void> {
    if (remainingDepth <= 0) {
      return;
    }

    const directReplies = await this.deps.postQuery.findReplies(
      new AtUri(post.uri),
      isAnchor ? limits.direct : limits.nested,
    );
    structure.set(post.uri, directReplies);

    await Promise.all(
      directReplies.map((reply) =>
        this.collectReplyTree({
          post: reply,
          remainingDepth: remainingDepth - 1,
          limits,
          structure,
          isAnchor: false,
        }),
      ),
    );
  }

  private aggregateAllUris({
    targetPost,
    parentPosts,
    replyTree,
  }: {
    targetPost: PostDto;
    parentPosts: PostDto[];
    replyTree: Map<string, PostDto[]>;
  }): Set<string> {
    const uris = new Set<string>();
    uris.add(targetPost.uri);

    for (const post of parentPosts) {
      uris.add(post.uri);
    }

    for (const replies of replyTree.values()) {
      replies.forEach((reply) => uris.add(reply.uri));
    }
    return uris;
  }

  private buildParentThread(
    parentPosts: PostDto[],
    nodeMap: Map<string, ThreadViewPost>,
  ): ThreadViewPost | undefined {
    if (parentPosts.length === 0) {
      return undefined;
    }

    const threadViews = parentPosts
      .map((post) => nodeMap.get(post.uri))
      .filter((view) => view !== undefined);

    // threadViewsは[親、親の親、親の親の親...]の順
    // 一番上の親から逆方向に組み上げていく(最初のchildThreadはundefined)のでreduceRightを使用
    return threadViews.reduceRight<ThreadViewPost | undefined>(
      (childThread, currentThread) => ({
        ...currentThread,
        parent: childThread,
      }),
      undefined,
    );
  }

  private buildReplyThreads({
    post,
    remainingDepth,
    nodeMap,
    replyTree,
  }: {
    post: PostDto;
    remainingDepth: number;
    nodeMap: Map<string, ThreadViewPost>;
    replyTree: Map<string, PostDto[]>;
  }): ThreadViewPost[] {
    if (remainingDepth <= 0) {
      return [];
    }

    const directReplies = replyTree.get(post.uri) ?? [];

    return directReplies
      .map((reply) => {
        const node = nodeMap.get(reply.uri);
        if (!node) return null;

        const nestedReplies = this.buildReplyThreads({
          post: reply,
          remainingDepth: remainingDepth - 1,
          nodeMap,
          replyTree,
        });

        return {
          ...node,
          replies: nestedReplies,
        };
      })
      .filter((thread) => thread !== null);
  }
}
