import type { Did } from "@atproto/did";
import type * as AppBskyFeedGetActorLikes from "@repo/client/app/bsky/feed/getActorLikes";

import type { FeedItemDto } from "../../../application/dto/feed-item-dto.js";
import { createCursorPaginator } from "../../../application/utils/pagination.js";
import type { ILikeQuery } from "../../interfaces/queries/like-query.js";
import type { FeedViews } from "../../views/feed-views.js";
import type { ViewContextFactory } from "../../views/view-context.js";

export class GetActorLikesUseCase {
  constructor(
    private readonly deps: {
      likeQuery: ILikeQuery;
      viewContextFactory: ViewContextFactory;
      feedViews: FeedViews;
    },
  ) {}

  async execute(params: {
    accountDid: Did;
    limit: number;
    cursor?: Date;
    viewerDid: Did | null;
  }): Promise<AppBskyFeedGetActorLikes.$OutputBody> {
    const paginator = createCursorPaginator<FeedItemDto>({
      limit: params.limit,
      getCursor: (item) => item.sortAt.toISOString(),
    });

    const feedItems = await this.deps.likeQuery.findAccountLikeFeedItems({
      accountDid: params.accountDid,
      limit: paginator.queryLimit,
      cursor: params.cursor,
    });
    const page = paginator.extractPage(feedItems);

    const ctx = this.deps.viewContextFactory.create({
      viewerDid: params.viewerDid,
    });
    const feed = await Promise.all(
      page.items.map((item) => this.deps.feedViews.feedViewPost(item, ctx)),
    );

    return {
      feed: feed.filter((item) => item !== undefined),
      cursor: page.cursor,
    };
  }
}
