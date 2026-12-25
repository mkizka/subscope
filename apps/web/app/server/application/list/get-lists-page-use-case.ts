import type { AtIdentifierString } from "@atproto/syntax";

import type { ListDto } from "@/app/server/application/dto/list";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListsPageUseCaseFactory = ({
  listFetcher,
  accountFetcher,
}: {
  listFetcher: IListFetcher;
  accountFetcher: IAccountFetcher;
}) => ({
  async execute(
    did: string,
    account: AtIdentifierString,
  ): Promise<{ lists: ListDto[]; isSelf: boolean }> {
    const [lists, profile] = await Promise.all([
      listFetcher.findLists(did, account),
      accountFetcher.findProfile(did, account),
    ]);
    return { lists, isSelf: profile.did === did };
  },
});
