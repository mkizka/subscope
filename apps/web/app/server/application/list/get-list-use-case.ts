import type { AtIdentifierString } from "@atproto/syntax";

import type { ListDto } from "@/app/server/application/dto/list";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListUseCaseFactory = ({
  listFetcher,
}: {
  listFetcher: IListFetcher;
}) => ({
  async execute(
    did: string,
    params: { account: AtIdentifierString; rkey: string },
  ): Promise<{ list: ListDto; isSelf: boolean }> {
    const list = await listFetcher.findList(did, params);
    return { list, isSelf: list.creatorDid === did };
  },
});
