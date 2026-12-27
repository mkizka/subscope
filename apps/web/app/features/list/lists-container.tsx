import { useInfiniteQuery } from "@tanstack/react-query";

import { LoadMore } from "@/app/components/load-more";
import { ListsSkeleton } from "@/app/components/rows-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.lists.$handle";

import { ListLinks } from "./list-links";

type ListsResponse = Awaited<ReturnType<typeof loader>>["data"];

export function ListsContainer({ handle }: { handle: string }) {
  const query = useInfiniteQuery({
    queryKey: ["lists", handle],
    queryFn: ({ pageParam }) =>
      fetchJson<ListsResponse>(
        `/api/lists/${handle}?${new URLSearchParams(pageParam && { cursor: pageParam })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });

  if (!query.data) {
    return <ListsSkeleton />;
  }
  return (
    <>
      <ListLinks
        handle={handle}
        lists={query.data.pages.flatMap((page) => page.lists)}
      />
      <LoadMore query={query} />
    </>
  );
}
