import type { AtIdentifierString } from "@atproto/syntax";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";

export const getProfileUseCaseFactory = ({
  accountFetcher,
}: {
  accountFetcher: IAccountFetcher;
}) => ({
  execute: (did: string, account: AtIdentifierString) =>
    accountFetcher.findProfile(did, account),
});
