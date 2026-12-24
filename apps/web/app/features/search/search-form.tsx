import { type ComponentProps, useState } from "react";
import { Form, Link } from "react-router";

import { LoadingSpinner } from "@/app/components/loading-spinner";
import { Avatar } from "@/app/components/ui/avatar";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import type { AccountDto } from "@/app/server/application/dto/account";

import { SearchHistory } from "./search-history";

type Props = {
  formProps: ComponentProps<typeof Form>;
  inputProps: ComponentProps<"input">;
  loading: boolean;
  history: string[];
  onRemoveHistory: (word: string) => void;
  onClearHistory: () => void;
  suggestions: AccountDto[];
  suggestionsLoading: boolean;
};

export function SearchForm({
  formProps,
  inputProps,
  loading,
  history,
  onRemoveHistory,
  onClearHistory,
  suggestions,
  suggestionsLoading,
}: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <Form
      className="
        flex gap-2 p-4
        lg:px-6
      "
      {...formProps}
      onSubmit={(e) => {
        formProps.onSubmit?.(e);
        e.currentTarget.querySelector("input")?.blur();
      }}
    >
      <div
        className="relative flex-1"
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
      >
        <Input
          aria-label="検索語"
          placeholder="検索"
          autoComplete="off"
          {...inputProps}
        />
        {focused && history.length > 0 && (
          <SearchHistory
            history={history}
            hrefFor={(word) => `?${new URLSearchParams({ q: word })}`}
            onSelect={() => setFocused(false)}
            onRemove={onRemoveHistory}
            onClear={onClearHistory}
          />
        )}
        {focused && (suggestionsLoading || suggestions.length > 0) && (
          <div
            className="
              absolute inset-x-0 top-full z-dropdown mt-1 overflow-hidden
              rounded-xl border border-line bg-surface shadow-lg
            "
          >
            {suggestionsLoading ? (
              <LoadingSpinner label="候補を読み込み中" />
            ) : (
              <ul aria-label="アカウントの候補">
                {suggestions.map((account) => (
                  <li key={account.did}>
                    <Link
                      to={`/${account.handle}`}
                      className="
                        flex items-center gap-3 px-4 py-2
                        hover:bg-surface-2
                      "
                    >
                      <Avatar src={account.avatarUrl} size="sm" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-body">
                          {account.displayName || account.handle}
                        </span>
                        <span className="truncate text-label text-muted">
                          {account.handle}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <Button type="submit" loading={loading}>
        検索
      </Button>
    </Form>
  );
}
