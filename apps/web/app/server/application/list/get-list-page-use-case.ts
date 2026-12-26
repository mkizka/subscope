import type { AtIdentifierString } from "@atproto/syntax";

import type { ListDto, ListMemberDto } from "@/app/server/application/dto/list";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IBackfillFetcher } from "@/app/server/application/interfaces/backfill-fetcher";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListPageUseCaseFactory = ({
  listFetcher,
  backfillFetcher,
}: {
  listFetcher: IListFetcher;
  backfillFetcher: IBackfillFetcher;
}) => ({
  async execute(
    did: string,
    {
      account,
      rkey,
      tab,
      cursor,
    }: {
      account: AtIdentifierString;
      rkey: string;
      tab: "posts" | "members";
      cursor?: string;
    },
  ): Promise<{
    list: ListDto;
    members: ListMemberDto[];
    posts: TimelinePostDto[];
    isSelf: boolean;
    cursor?: string;
  }> {
    if (tab === "posts") {
      const { list } = await listFetcher.findList(did, { account, rkey });
      return {
        list,
        members: [],
        isSelf: list.creatorDid === did,
        ...(await listFetcher.findPosts(did, { listUri: list.uri, cursor })),
      };
    }
    const {
      list,
      members,
      cursor: next,
    } = await listFetcher.findList(did, { account, rkey, cursor });
    const statuses = await backfillFetcher.findMemberStatuses(
      members.map((member) => member.did),
    );
    return {
      list,
      members: members.map((member) => ({
        ...member,
        backfillStatus: statuses[member.did],
      })),
      posts: [],
      isSelf: list.creatorDid === did,
      cursor: next,
    };
  },
});
