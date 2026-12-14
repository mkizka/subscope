import type { BackfillStatus } from "@/app/lib/backfill-status";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";

export type BackfillStatusDto = {
  status: BackfillStatus;
};

export interface IGetBackfillStatusUseCase {
  execute: (did: string) => Promise<BackfillStatusDto>;
}

export const getBackfillStatusUseCaseFactory = ({
  backfillFetcher,
}: {
  backfillFetcher: IBackfillFetcher;
}): IGetBackfillStatusUseCase => ({
  async execute(did) {
    const statuses = await backfillFetcher.findMemberStatuses([did]);
    return { status: statuses[did] ?? "inProgress" };
  },
});
