import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { z } from "zodV4";

import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.list.$handle.$rkey";

import { ListDetail } from "./list-detail";
import { ListMembersContainer } from "./list-members-container";
import { ListPostsContainer } from "./list-posts-container";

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
  const { data } = useQuery({
    queryKey: ["list", handle, rkey],
    queryFn: () => fetchJson<ListResponse>(`/api/list/${handle}/${rkey}`),
    throwOnError: isLoadError,
  });

  if (!data) {
    return <PostsSkeleton />;
  }
  const { list, isSelf } = data;
  return (
    <ListDetail
      handle={handle}
      uri={list.uri}
      name={list.name}
      description={list.description}
      tab={tab}
      onTabChange={setTab}
      isSelf={isSelf}
      deleting={deletion.isPending}
      onDelete={() => deletion.mutate()}
    >
      {tab === "posts" ? (
        <ListPostsContainer listUri={list.uri} />
      ) : (
        <ListMembersContainer listUri={list.uri} isSelf={isSelf} />
      )}
    </ListDetail>
  );
}
