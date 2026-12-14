import type { AtIdentifierString } from "@atproto/syntax";
import type { ProfileViewDetailed } from "@repo/client/app/bsky/actor/defs";

import type { BackfillStatus } from "@/app/lib/backfill-status";
import type { ProfileTab } from "@/app/server/application/dto/account";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";

export interface IGetProfilePageUseCase {
  execute: (
    did: string,
    params: { account: AtIdentifierString; tab: ProfileTab; cursor?: string },
  ) => Promise<{
    profile: ProfileViewDetailed;
    isSelf: boolean;
    backfillStatus?: BackfillStatus;
    posts: TimelinePostDto[];
    cursor?: string;
  }>;
}

export const getProfilePageUseCaseFactory = ({
  accountFetcher,
  backfillFetcher,
}: {
  accountFetcher: IAccountFetcher;
  backfillFetcher: IBackfillFetcher;
}): IGetProfilePageUseCase => ({
  async execute(did, { account, tab, cursor }) {
    const [profile, { posts, cursor: next }] = await Promise.all([
      accountFetcher.findProfile(did, account),
      accountFetcher.findPosts(did, { account, tab, cursor }),
    ]);
    const statuses = await backfillFetcher.findMemberStatuses([profile.did]);
    return {
      profile,
      isSelf: profile.did === did,
      backfillStatus: statuses[profile.did],
      posts,
      cursor: next,
    };
  },
});
