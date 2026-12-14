import type { AtIdentifierString } from "@atproto/syntax";
import type { ProfileViewDetailed } from "@repo/client/app/bsky/actor/defs";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";

export interface IGetProfileUseCase {
  execute: (
    did: string,
    account: AtIdentifierString,
  ) => Promise<ProfileViewDetailed>;
}

export const getProfileUseCaseFactory = ({
  accountFetcher,
}: {
  accountFetcher: IAccountFetcher;
}): IGetProfileUseCase => ({
  execute: (did, account) => accountFetcher.findProfile(did, account),
});
