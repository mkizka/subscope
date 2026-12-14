import type { AtIdentifierString } from "@atproto/syntax";

import type { ListDto, ListMemberDto } from "@/app/server/application/dto/list";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export interface IGetListPageUseCase {
  execute: (
    did: string,
    params: {
      account: AtIdentifierString;
      rkey: string;
      tab: "posts" | "members";
    },
  ) => Promise<{
    list: ListDto;
    members: ListMemberDto[];
    posts: TimelinePostDto[];
    isSelf: boolean;
  }>;
}

export const getListPageUseCaseFactory = ({
  listFetcher,
  backfillFetcher,
}: {
  listFetcher: IListFetcher;
  backfillFetcher: IBackfillFetcher;
}): IGetListPageUseCase => ({
  async execute(did, { account, rkey, tab }) {
    const { list, members } = await listFetcher.findList(did, {
      account,
      rkey,
    });
    const [posts, statuses] = await Promise.all([
      tab === "posts" ? listFetcher.findPosts(did, list.uri) : [],
      backfillFetcher.findMemberStatuses(members.map((member) => member.did)),
    ]);
    return {
      list,
      members: members.map((member) => ({
        ...member,
        backfillStatus: statuses[member.did],
      })),
      posts,
      isSelf: list.creatorDid === did,
    };
  },
});
