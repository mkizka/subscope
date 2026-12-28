import type { ListDto, ListMemberDto } from "@/app/server/application/dto/list";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListMembersUseCaseFactory = ({
  listFetcher,
  backfillFetcher,
}: {
  listFetcher: IListFetcher;
  backfillFetcher: IBackfillFetcher;
}) => ({
  async execute(
    did: string,
    params: { listUri: ListDto["uri"]; cursor?: string },
  ): Promise<{ members: ListMemberDto[]; cursor?: string }> {
    const { members, cursor } = await listFetcher.findMembers(did, params);
    const statuses = await backfillFetcher.findMemberStatuses(
      members.map((member) => member.did),
    );
    return {
      members: members.map((member) => ({
        ...member,
        backfillStatus: statuses[member.did],
      })),
      cursor,
    };
  },
});
