import getInviteCodes from "@repo/client/me/subsco/admin/getInviteCodes";
import listServerMembers from "@repo/client/me/subsco/admin/listServerMembers";

import type { IAdminFetcher } from "@/app/server/application/interfaces/admin-fetcher";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";

export const adminFetcherFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IAdminFetcher => {
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) {
      throw new Error("Failed to restore OAuth session");
    }
    return agent;
  };

  return {
    async listServerMembers(did, cursor) {
      const agent = await restore(did);
      return agent.call(listServerMembers, { limit: 20, cursor });
    },
    async getInviteCodes(did, cursor) {
      const agent = await restore(did);
      return agent.call(getInviteCodes, { limit: 20, cursor });
    },
  };
};
