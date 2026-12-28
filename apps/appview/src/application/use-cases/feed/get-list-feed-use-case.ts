import type { Did } from "@atproto/did";
import type * as AppBskyFeedGetListFeed from "@repo/client/app/bsky/feed/getListFeed";

import type { FeedItemDto } from "../../../application/dto/feed-item-dto.js";
import { createCursorPaginator } from "../../../application/utils/pagination.js";
import type { ITimelineQuery } from "../../interfaces/queries/timeline-query.js";
import type { ResolvedAtUri } from "../../service/at-uri-service.js";
import type { FeedViews } from "../../views/feed-views.js";
import type { ViewContextFactory } from "../../views/view-context.js";

export class GetListFeedUseCase {
  constructor(
    private readonly deps: {
      timelineQuery: ITimelineQuery;
      viewContextFactory: ViewContextFactory;
      feedViews: FeedViews;
    },
  ) {}

  async execute(params: {
    listUri: ResolvedAtUri;
    limit: number;
    cursor?: string;
    viewerDid: Did | null;
  }): Promise<AppBskyFeedGetListFeed.$OutputBody> {
    const paginator = createCursorPaginator<FeedItemDto>({
      limit: params.limit,
      getCursor: (item) => item.sortAt.toISOString(),
    });

    const feedItems = await this.deps.timelineQuery.findListFeedItems({
      listUri: params.listUri.toString(),
      limit: paginator.queryLimit,
      cursor: params.cursor ? new Date(params.cursor) : undefined,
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
