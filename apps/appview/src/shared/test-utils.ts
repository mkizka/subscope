import { asClassArgs } from "@gyaku/di";
import { InMemoryJobScheduler } from "@repo/common/infrastructure";
import {
  InMemoryDidCache,
  InMemoryDidResolver,
  InMemoryJobQueue,
  InMemoryTransactionManager,
} from "@repo/common/test";

import { InMemoryAccountRepository } from "../infrastructure/account-repository/account-repository.in-memory.js";
import { InMemoryAssetUrlBuilder } from "../infrastructure/asset-url-builder/asset-url-builder.in-memory.js";
import { InMemoryHandleResolver } from "../infrastructure/handle-resolver/handle-resolver.in-memory.js";
import { InMemoryInviteCodeRepository } from "../infrastructure/invite-code-repository/invite-code-repository.in-memory.js";
import { InMemoryAccountQuery } from "../infrastructure/queries/account-query/account-query.in-memory.js";
import { InMemoryAccountStatsQuery } from "../infrastructure/queries/account-stats-query/account-stats-query.in-memory.js";
import { InMemoryFollowQuery } from "../infrastructure/queries/follow-query/follow-query.in-memory.js";
import { InMemoryGeneratorQuery } from "../infrastructure/queries/generator-query/generator-query.in-memory.js";
import { InMemoryLabelQuery } from "../infrastructure/queries/label-query/label-query.in-memory.js";
import { InMemoryLikeQuery } from "../infrastructure/queries/like-query/like-query.in-memory.js";
import { InMemoryListQuery } from "../infrastructure/queries/list-query/list-query.in-memory.js";
import { InMemoryNotificationQuery } from "../infrastructure/queries/notification-query/notification-query.in-memory.js";
import { InMemoryPostQuery } from "../infrastructure/queries/post-query/post-query.in-memory.js";
import { InMemoryRegistrationPolicyRepository } from "../infrastructure/registration-policy-repository/registration-policy-repository.in-memory.js";
import { InMemoryRegistrationRepository } from "../infrastructure/registration-repository/registration-repository.in-memory.js";
import { InMemoryTokenVerifier } from "../infrastructure/token-verifier/token-verifier.in-memory.js";
import type { Env } from "./env.js";
import { createAppRegistry } from "./registry.js";

export const testEnv = {
  NODE_ENV: "test",
  LOG_LEVEL: "error",
  PORT: 3001,
  PLC_URL: "https://plc.directory",
  PUBLIC_URL: "https://example.com",
  BLOB_PROXY_URL: "https://example.com",
  SERVICE_DID: "did:web:example.com",
  DATABASE_URL: "postgresql://postgres:password@localhost:5432/postgres",
  REDIS_URL: "redis://localhost:6379",
} satisfies Env;

// prettier-ignore
export const testRegistry = createAppRegistry(testEnv)
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  .replaceValue("db", {} as never)
  .replaceService("labelQuery", asClassArgs(InMemoryLabelQuery))
  .replaceService("accountRepository", asClassArgs(InMemoryAccountRepository))
  .replaceService("accountQuery", asClassArgs(InMemoryAccountQuery))
  .replaceService("accountStatsQuery", asClassArgs(InMemoryAccountStatsQuery))
  .replaceService("handleResolver", asClassArgs(InMemoryHandleResolver))
  .replaceService("notificationQuery", asClassArgs(InMemoryNotificationQuery))
  .replaceService("generatorQuery", asClassArgs(InMemoryGeneratorQuery))
  .replaceService("likeQuery", asClassArgs(InMemoryLikeQuery))
  .replaceService("postQuery", asClassArgs(InMemoryPostQuery))
  .replaceService("followQuery", asClassArgs(InMemoryFollowQuery))
  .replaceService("listQuery", asClassArgs(InMemoryListQuery))
  .replaceService("inviteCodeRepository", asClassArgs(InMemoryInviteCodeRepository))
  .replaceService("registrationRepository", asClassArgs(InMemoryRegistrationRepository))
  .replaceService("registrationPolicyRepository", asClassArgs(InMemoryRegistrationPolicyRepository))
  .replaceService("transactionManager", asClassArgs(InMemoryTransactionManager))
  .replaceService("assetUrlBuilder", asClassArgs(InMemoryAssetUrlBuilder))
  .replaceService("jobQueue", asClassArgs(InMemoryJobQueue))
  .replaceService("jobScheduler", asClassArgs(InMemoryJobScheduler))
  .replaceService("didCache", asClassArgs(InMemoryDidCache))
  .replaceService("didResolver", asClassArgs(InMemoryDidResolver))
  .replaceService("tokenVerifier", asClassArgs(InMemoryTokenVerifier));

export type TestServices = Awaited<ReturnType<typeof testRegistry.resolve>>;
