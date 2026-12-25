import type { DidString } from "@atproto/syntax";

import type { ListDto } from "@/app/server/application/dto/list";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListMembershipUseCaseFactory = ({
  listFetcher,
}: {
  listFetcher: IListFetcher;
}) => ({
  async execute(
    did: string,
    subjectDid: DidString,
  ): Promise<{ lists: (ListDto & { listItemUri?: string })[] }> {
    const items = await listFetcher.findListsWithMembership(did, subjectDid);
    return {
      lists: items.map(({ list, listItemUri }) => ({ ...list, listItemUri })),
    };
  },
});
