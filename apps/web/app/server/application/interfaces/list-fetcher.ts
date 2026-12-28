import type { AtIdentifierString, DidString } from "@atproto/syntax";

import type { ListDto, ListMemberDto } from "@/app/server/application/dto/list";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";

export interface IListFetcher {
  findLists: (
    did: string,
    params: { account: AtIdentifierString; cursor?: string },
  ) => Promise<{ lists: ListDto[]; cursor?: string }>;
  findList: (
    did: string,
    params: { account: AtIdentifierString; rkey: string },
  ) => Promise<ListDto>;
  findMembers: (
    did: string,
    params: { listUri: ListDto["uri"]; cursor?: string },
  ) => Promise<{ members: ListMemberDto[]; cursor?: string }>;
  findListsWithMembership: (
    did: string,
    params: { subjectDid: DidString; cursor?: string },
  ) => Promise<{
    lists: (ListDto & { listItemUri?: string })[];
    cursor?: string;
  }>;
  findPosts: (
    did: string,
    params: { listUri: ListDto["uri"]; cursor?: string },
  ) => Promise<{ posts: TimelinePostDto[]; cursor?: string }>;
}
