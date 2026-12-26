import type { AtIdentifierString } from "@atproto/syntax";
import type { ProfileViewDetailed } from "@repo/client/app/bsky/actor/defs";

import type {
  AccountDto,
  FollowListDto,
  ProfileTab,
} from "@/app/server/application/dto/account";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";

export interface IAccountFetcher {
  findProfile: (
    did: string,
    account: AtIdentifierString,
  ) => Promise<ProfileViewDetailed>;
  findPosts: (
    did: string,
    params: { account: AtIdentifierString; tab: ProfileTab; cursor?: string },
  ) => Promise<{ posts: TimelinePostDto[]; cursor?: string }>;
  findFollowList: (
    did: string,
    params: {
      account: AtIdentifierString;
      kind: "follows" | "followers";
      cursor?: string;
    },
  ) => Promise<FollowListDto>;
  findKnownFollowers: (
    did: string,
    params: { account: AtIdentifierString; cursor?: string },
  ) => Promise<FollowListDto>;
  findProfiles: (did: string, dids: string[]) => Promise<AccountDto[]>;
  isAdmin: (did: string) => Promise<boolean>;
  searchActors: (
    did: string,
    params: { q: string; cursor?: string },
  ) => Promise<{ accounts: AccountDto[]; cursor?: string }>;
  searchActorsTypeahead: (did: string, q: string) => Promise<AccountDto[]>;
}
