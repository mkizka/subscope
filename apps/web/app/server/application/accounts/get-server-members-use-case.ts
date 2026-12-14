import type { MembersDto } from "@/app/server/application/dto/members-dto";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export interface IGetServerMembersUseCase {
  execute: (q?: string) => Promise<MembersDto>;
}

export const getServerMembersUseCaseFactory = ({
  subscopeFetcher,
  backfillFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
  backfillFetcher: IBackfillFetcher;
}): IGetServerMembersUseCase => ({
  async execute(q) {
    const result = await subscopeFetcher.findMembers(q);
    const statuses = await backfillFetcher.findMemberStatuses(
      result.serverMembers.map((serverMember) => serverMember.did),
    );
    return {
      ...result,
      serverMembers: result.serverMembers.map((serverMember) => ({
        ...serverMember,
        backfillStatus: statuses[serverMember.did],
      })),
    };
  },
});
