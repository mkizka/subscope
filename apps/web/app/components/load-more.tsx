import type { UseInfiniteQueryResult } from "@tanstack/react-query";

import { InfiniteScrollTrigger } from "./infinite-scroll-trigger";
import { LoadingSpinner } from "./loading-spinner";

type Props = {
  query: Pick<
    UseInfiniteQueryResult,
    "fetchNextPage" | "hasNextPage" | "isFetchingNextPage"
  >;
};

export function LoadMore({ query }: Props) {
  if (!query.hasNextPage) return null;
  return (
    <LoadingSpinner label="続きを読み込み中">
      <InfiniteScrollTrigger
        onIntersect={() => void query.fetchNextPage({ cancelRefetch: false })}
        enabled={!query.isFetchingNextPage}
      />
    </LoadingSpinner>
  );
}
