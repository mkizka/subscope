import { Client } from "@atproto/lex";
import getFollowedAccounts from "@repo/client/me/subsco/server/getFollowedAccounts";
import getOperator from "@repo/client/me/subsco/server/getOperator";
import getRegistrationPolicy from "@repo/client/me/subsco/server/getRegistrationPolicy";
import getServerMembers from "@repo/client/me/subsco/server/getServerMembers";
import getSetupStatus from "@repo/client/me/subsco/server/getSetupStatus";
import getRegistrationStatus, {
  member,
} from "@repo/client/me/subsco/sync/getRegistrationStatus";

import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";
import type { Env } from "@/app/server/env";

export const subscopeFetcherFactory = ({
  env,
  oauthClient,
  memberCache,
}: {
  env: Pick<Env, "APPVIEW_URL">;
  oauthClient: IOAuthClient;
  memberCache: IMemberCache;
}): ISubscopeFetcher => {
  const publicClient = new Client(env.APPVIEW_URL);

  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) {
      throw new Error(`OAuth session not found: ${did}`);
    }
    return agent;
  };

  return {
    async isInitialized() {
      const { initialized } = await publicClient.call(getSetupStatus);
      return initialized;
    },
    getRegistrationPolicy() {
      return publicClient.call(getRegistrationPolicy);
    },
    async isMember(did) {
      const isCached = await memberCache.has(did);
      if (isCached) return true;
      const response = await (await restore(did)).call(getRegistrationStatus);
      const isMember = member.isTypeOf(response);
      if (isMember) await memberCache.add(did);
      return isMember;
    },
    async findOperator() {
      const { operator } = await publicClient.call(getOperator);
      return (
        operator && {
          did: operator.did,
          handle: operator.handle,
          displayName: operator.displayName,
          avatarUrl: operator.avatar,
        }
      );
    },
    async findMembers(q) {
      // ponytail: 最初の100件のみ。続きの読み込みはcursorを使うAPIルートを足すとき
      const { serverMembers } = await publicClient.call(getServerMembers, {
        limit: 100,
        q,
      });
      return {
        serverMembers: serverMembers.map(({ profile, isAdmin }) => ({
          did: profile.did,
          handle: profile.handle,
          displayName: profile.displayName,
          avatarUrl: profile.avatar,
          description: profile.description,
          isAdmin,
        })),
      };
    },
    async findFollowedAccounts(did, q) {
      // ponytail: 最初の100件のみ。続きの読み込みはcursorを使うAPIルートを足すとき
      const { followedAccounts } = await (
        await restore(did)
      ).call(getFollowedAccounts, { limit: 100, q });
      return {
        accounts: followedAccounts.map(({ profile, memberFollowersCount }) => ({
          did: profile.did,
          handle: profile.handle,
          displayName: profile.displayName,
          avatarUrl: profile.avatar,
          memberFollowersCount,
        })),
      };
    },
  };
};
