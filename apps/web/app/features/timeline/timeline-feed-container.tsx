import { useInfiniteQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { LoadMore } from "@/app/components/load-more";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.timeline";

import { TimelineFeed } from "./timeline-feed";

type TimelineResponse = Awaited<ReturnType<typeof loader>>["data"];

export function TimelineFeedContainer({
  local,
  empty,
}: {
  local: boolean;
  empty?: ReactNode;
}) {
  const name = local ? "local-timeline" : "timeline";
  const query = useInfiniteQuery({
    queryKey: [name],
    queryFn: ({ pageParam }) =>
      fetchJson<TimelineResponse>(
        `/api/${name}?${new URLSearchParams(pageParam ? { cursor: pageParam } : {})}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    refetchInterval: 60_000,
    throwOnError: isLoadError,
  });
  const { data, isFetchingNextPage, isRefetching } = query;

  if (!data) {
    return <PostsSkeleton />;
  }
  return (
    <>
      <TimelineFeed
        posts={data.pages.flatMap((page) => page.posts)}
        refreshing={isRefetching && !isFetchingNextPage}
        empty={empty}
      />
      <LoadMore query={query} />
    </>
  );
}
