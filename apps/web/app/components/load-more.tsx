import type { UseInfiniteQueryResult } from "@tanstack/react-query";

import { InfiniteScrollTrigger } from "./infinite-scroll-trigger";
import { LoadingSpinner } from "./loading-spinner";

type Props = {
  query: Pick<
    UseInfiniteQueryResult,
    | "fetchNextPage"
    | "hasNextPage"
    | "isFetchingNextPage"
    | "isFetchNextPageError"
  >;
};

export function LoadMore({ query }: Props) {
  if (!query.hasNextPage) return null;
  const failed = query.isFetchNextPageError && !query.isFetchingNextPage;
  const trigger = (
    <InfiniteScrollTrigger
      onIntersect={() => void query.fetchNextPage({ cancelRefetch: false })}
      enabled={!query.isFetchingNextPage}
      failed={failed}
    />
  );
  if (failed) return trigger;
  return <LoadingSpinner label="続きを読み込み中">{trigger}</LoadingSpinner>;
}
