import type { AtIdentifierString } from "@atproto/syntax";

import type { FollowListDto } from "@/app/server/application/dto/account";

export interface IFollowFetcher {
  findMemberFollowers: (params: {
    account: AtIdentifierString;
    cursor?: string;
  }) => Promise<FollowListDto>;
}
