import { asClassArgs, asFunctionArgs, createRegistry } from "@gyaku/di";
import {
  connectionPoolFactory,
  databaseFactory,
  HandleResolver,
} from "@repo/common/infrastructure";
import type { IHandleResolver } from "@repo/common/interface";

import { getFollowListUseCaseFactory } from "./application/accounts/get-follow-list-use-case";
import { getFollowedAccountsUseCaseFactory } from "./application/accounts/get-followed-accounts-use-case";
import { getMeUseCaseFactory } from "./application/accounts/get-me-use-case";
import { getProfilePageUseCaseFactory } from "./application/accounts/get-profile-page-use-case";
import { getProfileUseCaseFactory } from "./application/accounts/get-profile-use-case";
import { getServerMembersUseCaseFactory } from "./application/accounts/get-server-members-use-case";
import { addMemberUseCaseFactory } from "./application/admin/add-member-use-case";
import { createInviteCodeUseCaseFactory } from "./application/admin/create-invite-code-use-case";
import { deleteInviteCodeUseCaseFactory } from "./application/admin/delete-invite-code-use-case";
import { getInviteCodesUseCaseFactory } from "./application/admin/get-invite-codes-use-case";
import { getRegistrationPolicyUseCaseFactory } from "./application/admin/get-registration-policy-use-case";
import { grantAdminUseCaseFactory } from "./application/admin/grant-admin-use-case";
import { listServerMembersUseCaseFactory } from "./application/admin/list-server-members-use-case";
import { removeMemberUseCaseFactory } from "./application/admin/remove-member-use-case";
import { updateRegistrationPolicyUseCaseFactory } from "./application/admin/update-registration-policy-use-case";
import { toggleFollowUseCaseFactory } from "./application/follow/toggle-follow-use-case";
import { addListMemberUseCaseFactory } from "./application/list/add-list-member-use-case";
import { createListUseCaseFactory } from "./application/list/create-list-use-case";
import { deleteListUseCaseFactory } from "./application/list/delete-list-use-case";
import { getListMembershipUseCaseFactory } from "./application/list/get-list-membership-use-case";
import { getListPageUseCaseFactory } from "./application/list/get-list-page-use-case";
import { getListsPageUseCaseFactory } from "./application/list/get-lists-page-use-case";
import { removeListMemberUseCaseFactory } from "./application/list/remove-list-member-use-case";
import { updateListUseCaseFactory } from "./application/list/update-list-use-case";
import { checkMemberUseCaseFactory } from "./application/login/check-member-use-case";
import { getLoginStepUseCaseFactory } from "./application/login/get-login-step-use-case";
import { leaveMemberUseCaseFactory } from "./application/login/leave-member-use-case";
import { oauthCallbackUseCaseFactory } from "./application/login/oauth-callback-use-case";
import { registerAccountUseCaseFactory } from "./application/login/register-account-use-case";
import { countUnreadNotificationsUseCaseFactory } from "./application/notification/count-unread-notifications-use-case";
import { getNotificationsUseCaseFactory } from "./application/notification/get-notifications-use-case";
import { markNotificationsSeenUseCaseFactory } from "./application/notification/mark-notifications-seen-use-case";
import { createPostUseCaseFactory } from "./application/post/create-post-use-case";
import { deletePostUseCaseFactory } from "./application/post/delete-post-use-case";
import { getLinkCardUseCaseFactory } from "./application/post/get-link-card-use-case";
import { subscribePushUseCaseFactory } from "./application/push/subscribe-push-use-case";
import { unsubscribePushUseCaseFactory } from "./application/push/unsubscribe-push-use-case";
import { toggleReactionUseCaseFactory } from "./application/reaction/toggle-reaction-use-case";
import { searchUseCaseFactory } from "./application/search/search-use-case";
import {
  getQuotesUseCaseFactory,
  getReactorsUseCaseFactory,
  getThreadUseCaseFactory,
} from "./application/thread/get-thread-use-case";
import { getBackfillStatusUseCaseFactory } from "./application/timeline/get-backfill-status-use-case";
import {
  getLocalTimelineUseCaseFactory,
  getTimelineUseCaseFactory,
} from "./application/timeline/get-timeline-use-case";
import { env } from "./env";
import { accountFetcherFactory } from "./infrastructure/account/account-fetcher";
import { adminCommandFactory } from "./infrastructure/admin/admin-command";
import { adminFetcherFactory } from "./infrastructure/admin/admin-fetcher";
import { atPassportFactory } from "./infrastructure/auth/atpassport";
import { cookieSessionStorageFactory } from "./infrastructure/auth/cookie-session-storage";
import { oauthClientFactory } from "./infrastructure/auth/oauth-client";
import {
  sessionStoreFactory,
  stateStoreFactory,
} from "./infrastructure/auth/oauth-storage";
import { backfillFetcherFactory } from "./infrastructure/backfill/backfill-fetcher";
import { followCommandFactory } from "./infrastructure/follow/follow-command";
import { followFetcherFactory } from "./infrastructure/follow/follow-fetcher";
import { jobQueueFactory } from "./infrastructure/job-queue/job-queue";
import { listCommandFactory } from "./infrastructure/list/list-command";
import { listFetcherFactory } from "./infrastructure/list/list-fetcher";
import { loggerManagerFactory } from "./infrastructure/logger/logger";
import { memberCacheFactory } from "./infrastructure/member-cache/member-cache";
import { notificationCommandFactory } from "./infrastructure/notification/notification-command";
import { notificationFetcherFactory } from "./infrastructure/notification/notification-fetcher";
import { linkCardFetcherFactory } from "./infrastructure/post/link-card-fetcher";
import { linkCardRateLimiterFactory } from "./infrastructure/post/link-card-rate-limiter";
import { postCommandFactory } from "./infrastructure/post/post-command";
import { postFetcherFactory } from "./infrastructure/post/post-fetcher";
import { pushSubscriptionCommandFactory } from "./infrastructure/push/push-subscription-command";
import { reactionCommandFactory } from "./infrastructure/reaction/reaction-command";
import { subscopeCommandFactory } from "./infrastructure/subscope/subscope-command";
import { subscopeFetcherFactory } from "./infrastructure/subscope/subscope-fetcher";
import { threadFetcherFactory } from "./infrastructure/thread/thread-fetcher";
import { timelineFetcherFactory } from "./infrastructure/timeline/timeline-fetcher";

export const di = await createRegistry()
  .value("env", env)
  .service("loggerManager", ["env"], loggerManagerFactory)
  .service("connectionPool", ["env"], connectionPoolFactory)
  .service(
    "db",
    ["connectionPool", "loggerManager"],
    asFunctionArgs(databaseFactory),
  )
  .service("jobQueue", ["env"], jobQueueFactory)
  .service("memberCache", ["env"], memberCacheFactory)
  .service("oauthStateStore", ["db"], stateStoreFactory)
  .service("oauthSessionStore", ["db"], sessionStoreFactory)
  .service(
    "oauthClient",
    ["oauthStateStore", "oauthSessionStore", "loggerManager", "env"],
    oauthClientFactory,
  )
  .service("atPassport", ["env"], atPassportFactory)
  .service(
    "cookieSessionStorage",
    ["env", "oauthClient"],
    cookieSessionStorageFactory,
  )
  .service(
    "subscopeFetcher",
    ["env", "oauthClient", "memberCache"],
    subscopeFetcherFactory,
  )
  .service("subscopeCommand", ["oauthClient"], subscopeCommandFactory)
  .service(
    "getLoginStepUseCase",
    ["subscopeFetcher"],
    getLoginStepUseCaseFactory,
  )
  .service("checkMemberUseCase", ["subscopeFetcher"], checkMemberUseCaseFactory)
  .service(
    "registerAccountUseCase",
    ["subscopeCommand"],
    registerAccountUseCaseFactory,
  )
  .service(
    "leaveMemberUseCase",
    ["subscopeCommand", "memberCache"],
    leaveMemberUseCaseFactory,
  )
  .service(
    "oauthCallbackUseCase",
    ["oauthClient", "subscopeFetcher", "subscopeCommand", "loggerManager"],
    oauthCallbackUseCaseFactory,
  )
  .service("backfillFetcher", ["env"], backfillFetcherFactory)
  .service(
    "getServerMembersUseCase",
    ["subscopeFetcher", "backfillFetcher"],
    getServerMembersUseCaseFactory,
  )
  .service(
    "getFollowedAccountsUseCase",
    ["subscopeFetcher", "backfillFetcher"],
    getFollowedAccountsUseCaseFactory,
  )
  .service(
    "getBackfillStatusUseCase",
    ["backfillFetcher"],
    getBackfillStatusUseCaseFactory,
  )
  .service("notificationFetcher", ["oauthClient"], notificationFetcherFactory)
  .service("notificationCommand", ["oauthClient"], notificationCommandFactory)
  .service(
    "getNotificationsUseCase",
    ["notificationFetcher"],
    getNotificationsUseCaseFactory,
  )
  .service(
    "countUnreadNotificationsUseCase",
    ["notificationFetcher"],
    countUnreadNotificationsUseCaseFactory,
  )
  .service(
    "markNotificationsSeenUseCase",
    ["notificationCommand"],
    markNotificationsSeenUseCaseFactory,
  )
  .service("pushSubscriptionCommand", ["db"], pushSubscriptionCommandFactory)
  .service(
    "subscribePushUseCase",
    ["pushSubscriptionCommand"],
    subscribePushUseCaseFactory,
  )
  .service(
    "unsubscribePushUseCase",
    ["pushSubscriptionCommand"],
    unsubscribePushUseCaseFactory,
  )
  .service("timelineFetcher", ["env", "oauthClient"], timelineFetcherFactory)
  .service(
    "handleResolver",
    ["env"],
    asClassArgs<IHandleResolver>()(HandleResolver),
  )
  .service("linkCardFetcher", ["env"], linkCardFetcherFactory)
  .service("linkCardRateLimiter", ["env"], linkCardRateLimiterFactory)
  .service(
    "getLinkCardUseCase",
    ["linkCardFetcher", "linkCardRateLimiter"],
    getLinkCardUseCaseFactory,
  )
  .service(
    "postCommand",
    ["oauthClient", "handleResolver", "linkCardFetcher"],
    postCommandFactory,
  )
  .service("postFetcher", ["oauthClient"], postFetcherFactory)
  .service("getTimelineUseCase", ["timelineFetcher"], getTimelineUseCaseFactory)
  .service(
    "getLocalTimelineUseCase",
    ["timelineFetcher"],
    getLocalTimelineUseCaseFactory,
  )
  .service(
    "createPostUseCase",
    ["postCommand", "postFetcher"],
    createPostUseCaseFactory,
  )
  .service(
    "deletePostUseCase",
    ["postCommand", "postFetcher"],
    deletePostUseCaseFactory,
  )
  .service("adminFetcher", ["oauthClient"], adminFetcherFactory)
  .service("adminCommand", ["oauthClient"], adminCommandFactory)
  .service(
    "listServerMembersUseCase",
    ["adminFetcher"],
    listServerMembersUseCaseFactory,
  )
  .service("addMemberUseCase", ["adminCommand"], addMemberUseCaseFactory)
  .service(
    "removeMemberUseCase",
    ["adminCommand", "memberCache"],
    removeMemberUseCaseFactory,
  )
  .service("grantAdminUseCase", ["adminCommand"], grantAdminUseCaseFactory)
  .service(
    "getInviteCodesUseCase",
    ["adminFetcher"],
    getInviteCodesUseCaseFactory,
  )
  .service(
    "createInviteCodeUseCase",
    ["adminCommand"],
    createInviteCodeUseCaseFactory,
  )
  .service(
    "deleteInviteCodeUseCase",
    ["adminCommand"],
    deleteInviteCodeUseCaseFactory,
  )
  .service(
    "getRegistrationPolicyUseCase",
    ["subscopeFetcher"],
    getRegistrationPolicyUseCaseFactory,
  )
  .service(
    "updateRegistrationPolicyUseCase",
    ["adminCommand"],
    updateRegistrationPolicyUseCaseFactory,
  )
  .service("accountFetcher", ["oauthClient"], accountFetcherFactory)
  .service("followFetcher", ["env"], followFetcherFactory)
  .service("getMeUseCase", ["accountFetcher"], getMeUseCaseFactory)
  .service("getProfileUseCase", ["accountFetcher"], getProfileUseCaseFactory)
  .service(
    "getFollowListUseCase",
    ["accountFetcher", "backfillFetcher", "followFetcher"],
    getFollowListUseCaseFactory,
  )
  .service(
    "getProfilePageUseCase",
    ["accountFetcher", "backfillFetcher"],
    getProfilePageUseCaseFactory,
  )
  .service(
    "searchUseCase",
    ["accountFetcher", "timelineFetcher", "backfillFetcher"],
    searchUseCaseFactory,
  )
  .service("followCommand", ["oauthClient"], followCommandFactory)
  .service("reactionCommand", ["oauthClient"], reactionCommandFactory)
  .service("toggleFollowUseCase", ["followCommand"], toggleFollowUseCaseFactory)
  .service(
    "toggleReactionUseCase",
    ["reactionCommand"],
    toggleReactionUseCaseFactory,
  )
  .service("threadFetcher", ["oauthClient"], threadFetcherFactory)
  .service("getThreadUseCase", ["threadFetcher"], getThreadUseCaseFactory)
  .service("getQuotesUseCase", ["threadFetcher"], getQuotesUseCaseFactory)
  .service("getReactorsUseCase", ["threadFetcher"], getReactorsUseCaseFactory)
  .service("listFetcher", ["oauthClient"], listFetcherFactory)
  .service("listCommand", ["oauthClient"], listCommandFactory)
  .service(
    "getListsPageUseCase",
    ["listFetcher", "accountFetcher"],
    getListsPageUseCaseFactory,
  )
  .service(
    "getListPageUseCase",
    ["listFetcher", "backfillFetcher"],
    getListPageUseCaseFactory,
  )
  .service(
    "getListMembershipUseCase",
    ["listFetcher"],
    getListMembershipUseCaseFactory,
  )
  .service("createListUseCase", ["listCommand"], createListUseCaseFactory)
  .service("updateListUseCase", ["listCommand"], updateListUseCaseFactory)
  .service("deleteListUseCase", ["listCommand"], deleteListUseCaseFactory)
  .service(
    "addListMemberUseCase",
    ["accountFetcher", "listCommand"],
    addListMemberUseCaseFactory,
  )
  .service(
    "removeListMemberUseCase",
    ["listCommand"],
    removeListMemberUseCaseFactory,
  )
  .resolve();
