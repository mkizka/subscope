import type { FollowedAccountsDto } from "@/app/server/application/dto/followed-accounts-dto";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export interface IGetFollowedAccountsUseCase {
  execute: (did: string, q?: string) => Promise<FollowedAccountsDto>;
}

export const getFollowedAccountsUseCaseFactory = ({
  subscopeFetcher,
  backfillFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
  backfillFetcher: IBackfillFetcher;
}): IGetFollowedAccountsUseCase => ({
  async execute(did, q) {
    const result = await subscopeFetcher.findFollowedAccounts(did, q);
    const statuses = await backfillFetcher.findMemberStatuses(
      result.accounts.map((account) => account.did),
    );
    return {
      ...result,
      accounts: result.accounts.map((account) => ({
        ...account,
        backfillStatus: statuses[account.did],
      })),
    };
  },
});
