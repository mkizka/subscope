import { asClassArgs } from "@gyaku/di";
import { InMemoryJobScheduler } from "@repo/common/infrastructure";
import {
  InMemoryDidCache,
  InMemoryDidResolver,
  InMemoryHandleResolver,
  InMemoryJobQueue,
  InMemoryTransactionManager,
} from "@repo/common/test";

import { InMemoryPostQuery } from "../infrastructure/queries/post-query/post-query.in-memory.js";
import { InMemoryProfileQuery } from "../infrastructure/queries/profile-query/profile-query.in-memory.js";
import { InMemoryRecordQuery } from "../infrastructure/queries/record-query/record-query.in-memory.js";
import { InMemoryRegistrationQuery } from "../infrastructure/queries/registration-query/registration-query.in-memory.js";
import { InMemoryRepoStatusFetcher } from "../infrastructure/repo-status-fetcher/repo-status-fetcher.in-memory.js";
import { InMemoryAccountRepository } from "../infrastructure/repositories/account-repository/account-repository.in-memory.js";
import { InMemoryAccountStatsRepository } from "../infrastructure/repositories/account-stats-repository/account-stats-repository.in-memory.js";
import { InMemoryFeedItemRepository } from "../infrastructure/repositories/feed-item-repository/feed-item-repository.in-memory.js";
import { InMemoryFollowRepository } from "../infrastructure/repositories/follow-repository/follow-repository.in-memory.js";
import { InMemoryGeneratorRepository } from "../infrastructure/repositories/generator-repository/generator-repository.in-memory.js";
import { InMemoryLikeRepository } from "../infrastructure/repositories/like-repository/like-repository.in-memory.js";
import { InMemoryListItemRepository } from "../infrastructure/repositories/list-item-repository/list-item-repository.in-memory.js";
import { InMemoryListRepository } from "../infrastructure/repositories/list-repository/list-repository.in-memory.js";
import { InMemoryNotificationRepository } from "../infrastructure/repositories/notification-repository/notification-repository.in-memory.js";
import { InMemoryPostRepository } from "../infrastructure/repositories/post-repository/post-repository.in-memory.js";
import { InMemoryProfileRepository } from "../infrastructure/repositories/profile-repository/profile-repository.in-memory.js";
import { InMemoryRecordRepository } from "../infrastructure/repositories/record-repository/record-repository.in-memory.js";
import { InMemoryRepoRevRepository } from "../infrastructure/repositories/repo-rev-repository/repo-rev-repository.in-memory.js";
import { InMemoryRepostRepository } from "../infrastructure/repositories/repost-repository/repost-repository.in-memory.js";
import { InMemoryTapClient } from "../infrastructure/tap-client/tap-client.in-memory.js";
import { InMemoryWebPushSender } from "../infrastructure/web-push-sender/web-push-sender.in-memory.js";
import type { Env } from "./env.js";
import { createWorkerRegistry } from "./registry.js";

export const testEnv = {
  NODE_ENV: "test",
  LOG_LEVEL: "error",
  PORT: 3003,
  PLC_URL: "https://plc.directory",
  DATABASE_URL: "postgresql://postgres:password@localhost:5432/postgres",
  REDIS_URL: "redis://localhost:6379",
  TAP_URL: "http://localhost:2480",
  JETSTREAM_URL: "https://jetstream.us-east.bsky.network",
  RELAY_URL: "https://relay1.us-east.bsky.network",
  MODERATION_URL: "https://mod.bsky.app",
  DATABASE_POOL_MAX: 32,
  VAPID_PUBLIC_KEY: undefined,
  VAPID_PRIVATE_KEY: undefined,
  VAPID_SUBJECT: undefined,
} satisfies Env;

// prettier-ignore
export const testRegistry = createWorkerRegistry(testEnv)
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  .replaceValue("db", {} as never)
  .replaceService("accountRepository", asClassArgs(InMemoryAccountRepository))
  .replaceService("accountStatsRepository", asClassArgs(InMemoryAccountStatsRepository))
  .replaceService("feedItemRepository", asClassArgs(InMemoryFeedItemRepository))
  .replaceService("followRepository", asClassArgs(InMemoryFollowRepository))
  .replaceService("generatorRepository", asClassArgs(InMemoryGeneratorRepository))
  .replaceService("likeRepository", asClassArgs(InMemoryLikeRepository))
  .replaceService("listRepository", asClassArgs(InMemoryListRepository))
  .replaceService("listItemRepository", asClassArgs(InMemoryListItemRepository))
  .replaceService("notificationRepository", asClassArgs(InMemoryNotificationRepository))
  .replaceService("postRepository", asClassArgs(InMemoryPostRepository))
  .replaceService("profileRepository", asClassArgs(InMemoryProfileRepository))
  .replaceService("postQuery", ["postRepository"], asClassArgs(InMemoryPostQuery))
  .replaceService("profileQuery", ["profileRepository"], asClassArgs(InMemoryProfileQuery))
  .replaceService("recordRepository", asClassArgs(InMemoryRecordRepository))
  .replaceService("recordQuery", ["recordRepository"], asClassArgs(InMemoryRecordQuery))
  .replaceService("repostRepository", asClassArgs(InMemoryRepostRepository))
  .replaceService("repoRevRepository", asClassArgs(InMemoryRepoRevRepository))
  .replaceService("registrationQuery", asClassArgs(InMemoryRegistrationQuery))
  .replaceService("transactionManager", asClassArgs(InMemoryTransactionManager))
  .replaceService("tapClient", asClassArgs(InMemoryTapClient))
  .replaceService("repoStatusFetcher", asClassArgs(InMemoryRepoStatusFetcher))
  .replaceService("jobQueue", asClassArgs(InMemoryJobQueue))
  .replaceService("didCache", asClassArgs(InMemoryDidCache))
  .replaceService("didResolver", asClassArgs(InMemoryDidResolver))
  .replaceService("handleResolver", asClassArgs(InMemoryHandleResolver))
  .replaceService("jobScheduler", asClassArgs(InMemoryJobScheduler))
  .replaceService("webPushSender", asClassArgs(InMemoryWebPushSender))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  .replaceValue("syncWorker", {} as never);

export type TestServices = Awaited<ReturnType<typeof testRegistry.resolve>>;

export const afterCommit = (task: () => Promise<void>) => void task();
