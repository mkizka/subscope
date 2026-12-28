import type { ListDto } from "@/app/server/application/dto/list";
import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";

export const getListPostsUseCaseFactory = ({
  listFetcher,
}: {
  listFetcher: IListFetcher;
}) => ({
  async execute(
    did: string,
    params: { listUri: ListDto["uri"]; cursor?: string },
  ): Promise<{ posts: TimelinePostDto[]; cursor?: string }> {
    return listFetcher.findPosts(did, params);
  },
});
