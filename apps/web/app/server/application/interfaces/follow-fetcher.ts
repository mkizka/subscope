import type { AtIdentifierString } from "@atproto/syntax";

export interface IFollowFetcher {
  findMemberFollowers: (subject: AtIdentifierString) => Promise<string[]>;
}
