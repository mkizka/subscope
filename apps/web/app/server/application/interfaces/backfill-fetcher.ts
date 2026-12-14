import type { BackfillStatus } from "@/app/lib/backfill-status";

export interface IBackfillFetcher {
  findMemberStatuses: (
    dids: string[],
  ) => Promise<Record<string, BackfillStatus>>;
}
