import { useQuery, useQueryClient } from "@tanstack/react-query";

import { BackButton, PageHeader } from "@/app/components/page-header";
import { isLoadError, isNotFoundError } from "@/app/lib/fetch-json";

import { getPressedPost, threadQueryOptions } from "./thread-query";
import { ThreadSkeleton } from "./thread-skeleton";
import { ThreadView } from "./thread-view";

type Props = {
  handle: string;
  rkey: string;
};

export function ThreadViewContainer(props: Props) {
  const queryClient = useQueryClient();
  const { data, error, isPlaceholderData } = useQuery({
    ...threadQueryOptions(props),
    placeholderData: () => {
      const post = getPressedPost(queryClient, props);
      return post && { ancestors: [], post, replies: [] };
    },
    throwOnError: (error, query) =>
      !isNotFoundError(error) && isLoadError(error, query),
  });

  return (
    <section aria-label="スレッド">
      <PageHeader key={String(isPlaceholderData)}>
        <BackButton />
        <h1 className="text-title">スレッド</h1>
      </PageHeader>
      {isNotFoundError(error) ? (
        <p className="py-8 text-center text-label text-muted">
          投稿が見つかりません
        </p>
      ) : data ? (
        <ThreadView thread={data} pending={isPlaceholderData} />
      ) : (
        <ThreadSkeleton />
      )}
    </section>
  );
}
