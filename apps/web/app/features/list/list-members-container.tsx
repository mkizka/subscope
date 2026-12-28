import { useInfiniteQuery } from "@tanstack/react-query";

import { LoadMore } from "@/app/components/load-more";
import { AccountsSkeleton } from "@/app/components/rows-skeleton";
import { AccountList } from "@/app/features/account/account-list";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.list-members";

import { AddListMemberForm, RemoveListMemberButton } from "./list-member-forms";

type ListMembersResponse = Awaited<ReturnType<typeof loader>>["data"];

type Props = {
  listUri: string;
  isSelf: boolean;
};

export function ListMembersContainer({ listUri, isSelf }: Props) {
  const query = useInfiniteQuery({
    queryKey: ["list-members", listUri],
    queryFn: ({ pageParam }) =>
      fetchJson<ListMembersResponse>(
        `/api/list-members?${new URLSearchParams({ listUri, ...(pageParam && { cursor: pageParam }) })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });

  return (
    <>
      {isSelf && <AddListMemberForm listUri={listUri} />}
      {query.data ? (
        <>
          <AccountList
            accounts={query.data.pages.flatMap((page) => page.members)}
            renderAction={
              isSelf
                ? (member) => (
                    <RemoveListMemberButton listItemUri={member.listItemUri} />
                  )
                : undefined
            }
          />
          <LoadMore query={query} />
        </>
      ) : (
        <AccountsSkeleton />
      )}
    </>
  );
}
