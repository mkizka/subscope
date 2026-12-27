import type { Did } from "@atproto/did";

import type { FeedItemDto } from "../../dto/feed-item-dto.js";

type FindParams = {
  accountDid: Did;
  limit: number;
  cursor?: Date;
};

export interface IAuthorFeedQuery {
  findFeedItems: (params: FindParams) => Promise<FeedItemDto[]>;
  findFeedItemsWithoutReplies: (params: FindParams) => Promise<FeedItemDto[]>;
  findFeedItemsWithoutReposts: (params: FindParams) => Promise<FeedItemDto[]>;
  findFeedItemsWithMedia: (params: FindParams) => Promise<FeedItemDto[]>;
  findFeedItemsWithVideo: (params: FindParams) => Promise<FeedItemDto[]>;
  findFeedItemsWithAuthorThreads: (
    params: FindParams,
  ) => Promise<FeedItemDto[]>;
}
