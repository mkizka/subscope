import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { IPushSubscriptionCommand } from "@/app/server/application/interfaces/push-subscription-command";

export const clearMemberDataFactory =
  ({
    memberCache,
    pushSubscriptionCommand,
    oauthClient,
  }: {
    memberCache: IMemberCache;
    pushSubscriptionCommand: IPushSubscriptionCommand;
    oauthClient: IOAuthClient;
  }) =>
  async (did: string) => {
    await memberCache.delete(did);
    await pushSubscriptionCommand.deleteAll(did);
    await oauthClient.revoke(did);
  };
