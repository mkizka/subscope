import type { AtIdentifierString } from "@atproto/syntax";

import type { FollowListDto } from "@/app/server/application/dto/account";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { IFollowFetcher } from "@/app/server/application/interfaces/follow-fetcher";

export interface IGetFollowListUseCase {
  execute: (
    did: string,
    params: {
      account: AtIdentifierString;
      kind: "follows" | "followers";
      filter?: "member" | "known";
      cursor?: string;
    },
  ) => Promise<FollowListDto>;
}

export const getFollowListUseCaseFactory = ({
  accountFetcher,
  backfillFetcher,
  followFetcher,
}: {
  accountFetcher: IAccountFetcher;
  backfillFetcher: IBackfillFetcher;
  followFetcher: IFollowFetcher;
}): IGetFollowListUseCase => ({
  async execute(did, { account, kind, filter, cursor }) {
    let list =
      kind === "followers" && filter === "known"
        ? await accountFetcher.findKnownFollowers(did, { account, cursor })
        : await accountFetcher.findFollowList(did, { account, kind, cursor });
    if (kind === "followers" && filter === "member") {
      const dids = await followFetcher.findMemberFollowers(account);
      list = {
        subject: list.subject,
        accounts: await accountFetcher.findProfiles(did, dids),
      };
    }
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
