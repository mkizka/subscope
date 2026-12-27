import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";

import { LoadMore } from "@/app/components/load-more";
import { BackLink, PageHeader } from "@/app/components/page-header";
import { AccountsSkeleton } from "@/app/components/rows-skeleton";
import { StickyTabs } from "@/app/components/ui/tabs";
import { AccountList } from "@/app/features/account/account-list";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.profile.$handle.$kind";

type FollowListResponse = Awaited<ReturnType<typeof loader>>["data"];

const titles = { follows: "フォロー", followers: "フォロワー" };
const emptyMessages = {
  follows: "フォローしているアカウントはありません",
  followers: "フォロワーはいません",
};
const filters = ["member", "known"] as const;

type Props = {
  handle: string;
  kind: "follows" | "followers";
};

export function FollowListContainer({ handle, kind }: Props) {
  const filterParam = useSearchParams()[0].get("filter");
  const filter =
    kind === "followers"
      ? filters.find((value) => value === filterParam)
      : undefined;
  const query = useInfiniteQuery({
    queryKey: ["follow-list", handle, kind, filter ?? "all"],
    queryFn: ({ pageParam }) => {
      const search = new URLSearchParams({
        ...(filter && { filter }),
        ...(pageParam && { cursor: pageParam }),
      }).toString();
      return fetchJson<FollowListResponse>(
        `/api/profile/${encodeURIComponent(handle)}/${kind}${search && `?${search}`}`,
      );
    },
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });
  const { data: pages } = query;
  const data = pages?.pages[0];
  const accounts = pages?.pages.flatMap((page) => page.accounts);

  const subject = data?.subject;
  return (
    <>
      <PageHeader>
        <BackLink to={`/${handle}`} />
        <h1 className="truncate text-title">
          {subject ? `${subject.displayName || subject.handle}の` : ""}
          {titles[kind]}
        </h1>
      </PageHeader>
      {kind === "followers" && (
        <StickyTabs
          tabs={[
            { to: ".", label: "すべて", selected: !filter },
            {
              to: "?filter=known",
              label: "知り合い",
              selected: filter === "known",
            },
            {
              to: "?filter=member",
              label: "メンバー",
              selected: filter === "member",
            },
          ]}
        />
      )}
      {!accounts ? (
        <AccountsSkeleton />
      ) : accounts.length === 0 ? (
        <p className="py-8 text-center text-label text-muted">
          {filter === "known"
            ? "知り合いのフォロワーはいません"
            : emptyMessages[kind]}
        </p>
      ) : (
        <>
          <AccountList accounts={accounts} />
          <LoadMore query={query} />
        </>
      )}
    </>
  );
}
