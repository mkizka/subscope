import type { AccountDto } from "@/app/server/application/dto/account";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { ITimelineFetcher } from "@/app/server/application/interfaces/timeline-fetcher";

export const searchUseCaseFactory = ({
  accountFetcher,
  timelineFetcher,
  backfillFetcher,
}: {
  accountFetcher: IAccountFetcher;
  backfillFetcher: IBackfillFetcher;
  timelineFetcher: ITimelineFetcher;
}) => ({
  async execute(
    did: string,
    {
      q,
      tab,
      cursor,
    }: { q: string; tab: "accounts" | "posts"; cursor?: string },
  ): Promise<{
    accounts: AccountDto[];
    posts: TimelinePostDto[];
    cursor?: string;
  }> {
    if (tab === "posts") {
      return {
        accounts: [],
        ...(await timelineFetcher.searchPosts(did, { q, cursor })),
      };
    }
    const { accounts, cursor: next } = await accountFetcher.searchActors(did, {
      q,
      cursor,
    });
    const statuses = await backfillFetcher.findMemberStatuses(
      accounts.map((account) => account.did),
    );
    return {
      accounts: accounts.map((account) => ({
        ...account,
        backfillStatus: statuses[account.did],
      })),
      posts: [],
      cursor: next,
    };
  },
});
