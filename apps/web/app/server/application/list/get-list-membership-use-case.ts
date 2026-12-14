import type { DidString } from "@atproto/syntax";

import type { ListDto } from "@/app/server/application/dto/list";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export interface IGetListMembershipUseCase {
  execute: (
    did: string,
    subjectDid: DidString,
  ) => Promise<{ lists: (ListDto & { listItemUri?: string })[] }>;
}

export const getListMembershipUseCaseFactory = ({
  listFetcher,
}: {
  listFetcher: IListFetcher;
}): IGetListMembershipUseCase => ({
  async execute(did, subjectDid) {
    const items = await listFetcher.findListsWithMembership(did, subjectDid);
    return {
      lists: items.map(({ list, listItemUri }) => ({ ...list, listItemUri })),
    };
  },
});
