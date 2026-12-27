import { useInfiniteQuery } from "@tanstack/react-query";

import { LoadMore } from "@/app/components/load-more";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { AccountsSkeleton } from "@/app/components/rows-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.search";

import { SearchResults } from "./search-results";

type SearchResponse = Awaited<ReturnType<typeof loader>>["data"];

type Props = {
  q: string;
  tab: "accounts" | "posts";
};

export function SearchResultsContainer({ q, tab }: Props) {
  const query = useInfiniteQuery({
    queryKey: ["search", tab, q],
    queryFn: ({ pageParam }) =>
      fetchJson<SearchResponse>(
        `/api/search?${new URLSearchParams({ q, ...(tab === "accounts" && { tab }), ...(pageParam && { cursor: pageParam }) })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });
  const { data } = query;

  if (!data) {
    return tab === "posts" ? <PostsSkeleton /> : <AccountsSkeleton />;
  }
  return (
    <>
      <SearchResults
        tab={tab}
        accounts={data.pages.flatMap((page) => page.accounts)}
        posts={data.pages.flatMap((page) => page.posts)}
      />
      <LoadMore query={query} />
    </>
  );
}
