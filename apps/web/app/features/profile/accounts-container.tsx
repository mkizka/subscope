import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { AccountsSkeleton } from "@/app/components/rows-skeleton";
import { Input } from "@/app/components/ui/input";
import { StickyTabs } from "@/app/components/ui/tabs";
import { type Account, AccountList } from "@/app/features/account/account-list";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader as followedLoader } from "@/app/routes/api.followed-accounts";
import type { loader as serverMembersLoader } from "@/app/routes/api.server-members";

type ServerMembersResponse = Awaited<
  ReturnType<typeof serverMembersLoader>
>["data"];
type FollowedResponse = Awaited<ReturnType<typeof followedLoader>>["data"];

export function AccountsContainer() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const [input, setInput] = useState(q);
  const [followed, setFollowed] = useState(false);

  const serverMembersQuery = useQuery({
    queryKey: ["clientServerMembers", q],
    queryFn: () =>
      fetchJson<ServerMembersResponse>(
        `/api/server-members?${new URLSearchParams({ q })}`,
      ),
    placeholderData: keepPreviousData,
    throwOnError: isLoadError,
  });
  const followedQuery = useQuery({
    queryKey: ["followedAccounts", q],
    queryFn: () =>
      fetchJson<FollowedResponse>(
        `/api/followed-accounts?${new URLSearchParams({ q })}`,
      ),
    placeholderData: keepPreviousData,
    throwOnError: isLoadError,
  });
  const serverMembers = serverMembersQuery.data;
  const followedData = followedQuery.data;

  const accounts: Account[] | undefined = followed
    ? followedData?.accounts
    : serverMembers?.serverMembers;

  return (
    <>
      <StickyTabs
        tabs={[
          {
            label: "メンバー",
            selected: !followed,
            onClick: () => setFollowed(false),
          },
          {
            label: "誰かがフォロー",
            selected: followed,
            onClick: () => setFollowed(true),
          },
        ]}
      />
      <div
        className="
          p-4
          lg:px-6
        "
      >
        <Input
          type="search"
          aria-label="アカウントを検索"
          placeholder="名前・ハンドルで検索"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setParams(
              (prev) => {
                const next = new URLSearchParams(prev);
                if (e.target.value) next.set("q", e.target.value);
                else next.delete("q");
                return next;
              },
              { replace: true },
            );
          }}
        />
      </div>
      {accounts ? (
        accounts.length > 0 ? (
          <AccountList accounts={accounts} />
        ) : (
          <p className="p-4 text-center text-muted">
            アカウントが見つかりません
          </p>
        )
      ) : (
        <AccountsSkeleton />
      )}
    </>
  );
}
