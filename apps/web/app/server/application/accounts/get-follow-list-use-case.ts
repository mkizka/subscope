import type { AtIdentifierString } from "@atproto/syntax";

import type { FollowListDto } from "@/app/server/application/dto/account";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { IFollowFetcher } from "@/app/server/application/interfaces/follow-fetcher";

export const getFollowListUseCaseFactory = ({
  accountFetcher,
  backfillFetcher,
  followFetcher,
}: {
  accountFetcher: IAccountFetcher;
  backfillFetcher: IBackfillFetcher;
  followFetcher: IFollowFetcher;
}) => ({
  async execute(
    did: string,
    {
      account,
      kind,
      filter,
      cursor,
    }: {
      account: AtIdentifierString;
      kind: "follows" | "followers";
      filter?: "member" | "known";
      cursor?: string;
    },
  ): Promise<FollowListDto> {
    const findList = async (): Promise<FollowListDto> => {
      if (kind === "followers" && filter === "known") {
        return accountFetcher.findKnownFollowers(did, { account, cursor });
      }
      if (kind === "followers" && filter === "member") {
        const dids = await followFetcher.findMemberFollowers(account);
        return { accounts: await accountFetcher.findProfiles(did, dids) };
      }
      return accountFetcher.findFollowList(did, { account, kind, cursor });
    };
    const list = await findList();
    const statuses = await backfillFetcher.findMemberStatuses(
      list.accounts.map((item) => item.did),
    );
    return {
      ...list,
      accounts: list.accounts.map((item) => ({
        ...item,
        backfillStatus: statuses[item.did],
      })),
    };
  },
});
