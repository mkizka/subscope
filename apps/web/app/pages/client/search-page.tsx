import { parseWithZod } from "@conform-to/zod/v4";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { AppLayout } from "@/app/components/app-layout";
import { PageHeader } from "@/app/components/page-header";
import { StickyTabs } from "@/app/components/ui/tabs";
import { DrawerContainer } from "@/app/features/navigation/drawer-container";
import {
  SearchFormContainer,
  searchSchema,
} from "@/app/features/search/search-form-container";
import { SearchResultsContainer } from "@/app/features/search/search-results-container";

type Props = {
  defaultTab?: "posts" | "accounts";
};

export function SearchPage({ defaultTab = "posts" }: Props) {
  const [searchParams] = useSearchParams();
  const submission = parseWithZod(searchParams, { schema: searchSchema });
  const q = submission.status === "success" ? submission.value.q : undefined;
  const [tab, setTab] = useState(defaultTab);
  return (
    <AppLayout>
      <PageHeader>
        <DrawerContainer />
        <h1 className="text-title">検索</h1>
      </PageHeader>
      <SearchFormContainer key={q} q={q} />
      <StickyTabs
        tabs={(
          [
            ["posts", "投稿"],
            ["accounts", "ユーザー"],
          ] as const
        ).map(([value, label]) => ({
          label,
          selected: tab === value,
          onClick: () => setTab(value),
        }))}
      />
      {q ? (
        <SearchResultsContainer q={q} tab={tab} />
      ) : (
        <p className="p-6 text-center text-label text-muted">
          名前・ハンドル・投稿の本文から、このサーバーに保存されているアカウントと投稿を検索できます
        </p>
      )}
    </AppLayout>
  );
}
