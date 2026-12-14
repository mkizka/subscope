import type { AccountDto } from "@/app/server/application/dto/account";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { ITimelineFetcher } from "@/app/server/application/interfaces/timeline-fetcher";

export interface ISearchUseCase {
  execute: (
    did: string,
    params: { q: string; tab: "accounts" | "posts" },
  ) => Promise<{ accounts: AccountDto[]; posts: TimelinePostDto[] }>;
}

export const searchUseCaseFactory = ({
  accountFetcher,
  timelineFetcher,
  backfillFetcher,
}: {
  accountFetcher: IAccountFetcher;
  backfillFetcher: IBackfillFetcher;
  timelineFetcher: ITimelineFetcher;
}): ISearchUseCase => ({
  async execute(did, { q, tab }) {
    if (tab === "posts") {
      return { accounts: [], posts: await timelineFetcher.searchPosts(did, q) };
    }
    const accounts = await accountFetcher.searchActors(did, q);
    const statuses = await backfillFetcher.findMemberStatuses(
      accounts.map((account) => account.did),
    );
    return {
      accounts: accounts.map((account) => ({
        ...account,
        backfillStatus: statuses[account.did],
      })),
      posts: [],
    };
  },
});
