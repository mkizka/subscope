import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { z } from "zodV4";

import { LoadMore } from "@/app/components/load-more";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { AccountsSkeleton } from "@/app/components/rows-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.list.$handle.$rkey";

import { ListDetail } from "./list-detail";

export const deleteListSchema = z.object({ rkey: z.string() });

type ListResponse = Awaited<ReturnType<typeof loader>>["data"];

type Props = {
  handle: string;
  rkey: string;
};

export function ListDetailContainer({ handle, rkey }: Props) {
  const [tab, setTab] = useState<"posts" | "members">("posts");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: () =>
      fetchJson<null>("/api/my-lists", {
        method: "DELETE",
        body: new URLSearchParams({ rkey }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ refetchType: "none" });
      await navigate(`/${handle}`, { replace: true });
    },
  });
  const query = useInfiniteQuery({
    queryKey: ["list", handle, rkey, tab],
    queryFn: ({ pageParam }) =>
      fetchJson<ListResponse>(
        `/api/list/${handle}/${rkey}?${new URLSearchParams({ tab, ...(pageParam && { cursor: pageParam }) })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });
  const page = query.data?.pages[0];

  if (!query.data || !page) {
    return tab === "members" ? <AccountsSkeleton /> : <PostsSkeleton />;
  }
  const { list, isSelf } = page;
  return (
    <>
      <ListDetail
        handle={handle}
        uri={list.uri}
        name={list.name}
        description={list.description}
        tab={tab}
        onTabChange={setTab}
        posts={query.data.pages.flatMap((page) => page.posts)}
        members={query.data.pages.flatMap((page) => page.members)}
        isSelf={isSelf}
        deleting={deletion.isPending}
        onDelete={() => deletion.mutate()}
      />
      <LoadMore query={query} />
    </>
  );
}
