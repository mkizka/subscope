import { useInfiniteQuery } from "@tanstack/react-query";

import { LoadMore } from "@/app/components/load-more";
import { BackLink, PageHeader } from "@/app/components/page-header";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { TimelineFeed } from "@/app/features/timeline/timeline-feed";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.quotes";

type QuotesResponse = Awaited<ReturnType<typeof loader>>["data"];

type Props = {
  handle: string;
  rkey: string;
};

export function QuotesContainer({ handle, rkey }: Props) {
  const query = useInfiniteQuery({
    queryKey: ["quotes", handle, rkey],
    queryFn: ({ pageParam }) =>
      fetchJson<QuotesResponse>(
        `/api/quotes?${new URLSearchParams({ handle, rkey, ...(pageParam && { cursor: pageParam }) })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });
  const { data } = query;

  const posts = data?.pages.flatMap((page) => page.posts);
  return (
    <section aria-label="引用">
      <PageHeader>
        <BackLink to={`/${handle}/post/${rkey}`} />
        <h1 className="text-title">引用</h1>
      </PageHeader>
      {!posts ? (
        <PostsSkeleton />
      ) : posts.length === 0 ? (
        <p className="py-8 text-center text-label text-muted">
          まだ引用されていません
        </p>
      ) : (
        <TimelineFeed posts={posts} />
      )}
      <LoadMore query={query} />
    </section>
  );
}
