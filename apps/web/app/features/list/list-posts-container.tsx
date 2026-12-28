import { useInfiniteQuery } from "@tanstack/react-query";

import { LoadMore } from "@/app/components/load-more";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { TimelineFeed } from "@/app/features/timeline/timeline-feed";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.list-posts";

type ListPostsResponse = Awaited<ReturnType<typeof loader>>["data"];

export function ListPostsContainer({ listUri }: { listUri: string }) {
  const query = useInfiniteQuery({
    queryKey: ["list-posts", listUri],
    queryFn: ({ pageParam }) =>
      fetchJson<ListPostsResponse>(
        `/api/list-posts?${new URLSearchParams({ listUri, ...(pageParam && { cursor: pageParam }) })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });

  if (!query.data) {
    return <PostsSkeleton />;
  }
  return (
    <>
      <TimelineFeed posts={query.data.pages.flatMap((page) => page.posts)} />
      <LoadMore query={query} />
    </>
  );
}
