import type { AtIdentifierString } from "@atproto/syntax";

import type { ListDto } from "@/app/server/application/dto/list";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListsPageUseCaseFactory = ({
  listFetcher,
}: {
  listFetcher: IListFetcher;
}) => ({
  async execute(
    did: string,
    params: { account: AtIdentifierString; cursor?: string },
  ): Promise<{ lists: ListDto[]; cursor?: string }> {
    return listFetcher.findLists(did, params);
  },
});
