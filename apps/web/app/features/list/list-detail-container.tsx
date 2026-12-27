import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigation, useSubmit } from "react-router";

import { LoadMore } from "@/app/components/load-more";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { AccountsSkeleton } from "@/app/components/rows-skeleton";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.list.$handle.$rkey";

import { ListDetail } from "./list-detail";

type ListResponse = Awaited<ReturnType<typeof loader>>["data"];

type Props = {
  handle: string;
  rkey: string;
};

export function ListDetailContainer({ handle, rkey }: Props) {
  const [tab, setTab] = useState<"posts" | "members">("posts");
  const submit = useSubmit();
  const navigation = useNavigation();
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
        deleting={navigation.formData?.get("intent") === "delete"}
        onDelete={() => submit({ intent: "delete" }, { method: "post" })}
      />
      <LoadMore query={query} />
    </>
  );
}
