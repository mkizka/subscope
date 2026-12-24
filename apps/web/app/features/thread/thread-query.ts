import { AtUri } from "@atproto/syntax";
import { type QueryClient, queryOptions } from "@tanstack/react-query";

import type { TimelinePost } from "@/app/features/timeline/timeline-feed";
import { fetchJson } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.thread";

type ThreadResponse = Awaited<ReturnType<typeof loader>>["data"];

type ThreadParams = { handle: string; rkey: string };

const pressedPostKey = ({ handle, rkey }: ThreadParams) => [
  "pressed-post",
  handle,
  rkey,
];

export const threadPath = (post: TimelinePost) =>
  `/${post.authorHandle}/post/${new AtUri(post.uri).rkey}`;

export const threadQueryOptions = ({ handle, rkey }: ThreadParams) =>
  queryOptions({
    queryKey: ["thread", handle, rkey],
    queryFn: () =>
      fetchJson<ThreadResponse>(
        `/api/thread?${new URLSearchParams({ handle, rkey })}`,
      ),
    retry: false,
    staleTime: 5_000,
  });

export function prepareThread(queryClient: QueryClient, post: TimelinePost) {
  const params = { handle: post.authorHandle, rkey: new AtUri(post.uri).rkey };
  queryClient.setQueryData(pressedPostKey(params), post);
  queryClient.query(threadQueryOptions(params)).catch(() => {});
}

export const getPressedPost = (
  queryClient: QueryClient,
  params: ThreadParams,
) => queryClient.getQueryData<TimelinePost>(pressedPostKey(params));
