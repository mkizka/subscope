import type { BackfillStatus } from "@/app/lib/backfill-status";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";

export type BackfillStatusDto = {
  status: BackfillStatus;
};

export const getBackfillStatusUseCaseFactory = ({
  backfillFetcher,
}: {
  backfillFetcher: IBackfillFetcher;
}) => ({
  async execute(did: string): Promise<BackfillStatusDto> {
    const statuses = await backfillFetcher.findMemberStatuses([did]);
    return { status: statuses[did] ?? "inProgress" };
  },
});
