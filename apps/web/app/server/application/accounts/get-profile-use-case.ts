import type { AtIdentifierString } from "@atproto/syntax";

import type { BackfillStatus } from "@/app/lib/backfill-status";
import type { ProfileDto } from "@/app/server/application/dto/account";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";

export const getProfileUseCaseFactory = ({
  accountFetcher,
  backfillFetcher,
}: {
  accountFetcher: IAccountFetcher;
  backfillFetcher: IBackfillFetcher;
}) => ({
  async execute(
    did: string,
    account: AtIdentifierString,
  ): Promise<{
    profile: ProfileDto;
    isSelf: boolean;
    backfillStatus?: BackfillStatus;
  }> {
    const profile = await accountFetcher.findProfile(did, account);
    const statuses = await backfillFetcher.findMemberStatuses([profile.did]);
    return {
      profile,
      isSelf: profile.did === did,
      backfillStatus: statuses[profile.did],
    };
  },
});
