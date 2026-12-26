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
    params: { subjectDid: DidString; cursor?: string },
  ): Promise<{
    lists: (ListDto & { listItemUri?: string })[];
    cursor?: string;
  }> {
    return listFetcher.findListsWithMembership(did, params);
  },
});
