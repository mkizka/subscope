import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { MouseEventHandler, ReactNode } from "react";

import { LoadMore } from "@/app/components/load-more";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import { useReloadTimeline } from "@/app/lib/use-reload-timeline";
import type { loader } from "@/app/routes/api.timeline";

import { postKey, TimelineFeed } from "./timeline-feed";
import { TimelineRefresh } from "./timeline-refresh";

type TimelineResponse = Awaited<ReturnType<typeof loader>>["data"];

const CHECK_INTERVAL = 60_000;

const isEmpty = (data?: { pages: TimelineResponse[] }) =>
  !!data?.pages.every((page) => page.posts.length === 0);

export function TimelineFeedContainer({
  local,
  empty,
  onClickCapture,
}: {
  local: boolean;
  empty?: ReactNode;
  onClickCapture?: MouseEventHandler;
}) {
  const name = local ? "local-timeline" : "timeline";
  const reloadTimeline = useReloadTimeline();
  const query = useInfiniteQuery({
    queryKey: [name],
    queryFn: ({ pageParam }) =>
      fetchJson<TimelineResponse>(
        `/api/${name}?${new URLSearchParams(pageParam ? { cursor: pageParam } : {})}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    staleTime: ({ state }) => (isEmpty(state.data) ? 0 : Infinity),
    refetchInterval: ({ state }) =>
      isEmpty(state.data) ? CHECK_INTERVAL : false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    throwOnError: isLoadError,
  });
  const { data, dataUpdatedAt, isFetchingNextPage, isRefetching } = query;
  const posts = data?.pages.flatMap((page) => page.posts) ?? [];
  const keys = posts.map(postKey);
  const { data: latest } = useQuery({
    queryKey: [`${name}-latest`, keys[0]],
    queryFn: () => fetchJson<TimelineResponse>(`/api/${name}?latest`),
    enabled: keys.length > 0,
    initialData: { posts: [] },
    initialDataUpdatedAt: dataUpdatedAt,
    staleTime: CHECK_INTERVAL,
    refetchInterval: CHECK_INTERVAL,
  });

  if (!data) {
    return <PostsSkeleton />;
  }
  return (
    <>
      <TimelineRefresh
        refreshing={isRefetching && !isFetchingNextPage}
        hasNewPosts={latest.posts.some((post) => !keys.includes(postKey(post)))}
        onShowNewPosts={reloadTimeline}
      />
      <div onClickCapture={onClickCapture}>
        <TimelineFeed posts={posts} empty={empty} />
        <LoadMore query={query} />
      </div>
    </>
  );
}
