import type { AtIdentifierString } from "@atproto/syntax";

import type { ProfileTab } from "@/app/server/application/dto/account";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";

export const getProfilePostsUseCaseFactory = ({
  accountFetcher,
}: {
  accountFetcher: IAccountFetcher;
}) => ({
  async execute(
    did: string,
    params: { account: AtIdentifierString; tab: ProfileTab; cursor?: string },
  ): Promise<{ posts: TimelinePostDto[]; cursor?: string }> {
    return accountFetcher.findPosts(did, params);
  },
});
