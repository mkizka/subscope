import type { DidString } from "@atproto/syntax";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";

export const getMeUseCaseFactory = ({
  accountFetcher,
  oauthClient,
}: {
  accountFetcher: IAccountFetcher;
  oauthClient: IOAuthClient;
}) => ({
  async execute(did: DidString): Promise<{
    did: string;
    avatarUrl?: string;
    displayName?: string;
    handle?: string;
    isAdmin: boolean;
    canWrite: boolean;
  }> {
    const [profile, isAdmin, canWrite] = await Promise.all([
      accountFetcher.findProfile(did, did).catch(() => undefined),
      accountFetcher.isAdmin(did),
      oauthClient.canWrite(did),
    ]);
    return {
      did,
      avatarUrl: profile?.avatar,
      displayName: profile?.displayName,
      handle: profile?.handle,
      isAdmin,
      canWrite,
    };
  },
});
