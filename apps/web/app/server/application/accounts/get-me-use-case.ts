import type { DidString } from "@atproto/syntax";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";

export const getMeUseCaseFactory = ({
  accountFetcher,
}: {
  accountFetcher: IAccountFetcher;
}) => ({
  async execute(did: DidString): Promise<{
    did: string;
    avatarUrl?: string;
    displayName?: string;
    handle?: string;
    isAdmin: boolean;
  }> {
    const [profile, isAdmin] = await Promise.all([
      accountFetcher.findProfile(did, did).catch(() => undefined),
      accountFetcher.isAdmin(did),
    ]);
    return {
      did,
      avatarUrl: profile?.avatar,
      displayName: profile?.displayName,
      handle: profile?.handle,
      isAdmin,
    };
  },
});
