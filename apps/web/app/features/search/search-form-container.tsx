import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useIsFetching, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zodV4";

import { fetchJson } from "@/app/lib/fetch-json";
import type { AccountDto } from "@/app/server/application/dto/account";

import { SearchForm } from "./search-form";
import { useSearchHistory } from "./use-search-history";

export const searchSchema = z.object({
  q: z.string().optional(),
  tab: z.literal("accounts").optional(),
  cursor: z.string().optional(),
});

type Props = {
  q?: string;
};

export const SearchFormContainer = ({ q }: Props) => {
  const { history, remove, clear } = useSearchHistory(q);
  const fetching =
    useIsFetching({
      queryKey: ["search"],
      predicate: ({ state }) => state.status === "pending",
    }) > 0;
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    if (!q) inputRef.current?.focus();
  }, [q]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(typed), 200);
    return () => clearTimeout(timer);
  }, [typed]);

  const { data: suggestions, isLoading } = useQuery({
    queryKey: ["search-typeahead", debounced],
    queryFn: () =>
      fetchJson<AccountDto[]>(
        `/api/search-typeahead?${new URLSearchParams({ q: debounced })}`,
      ),
    enabled: debounced !== "",
  });

  const [form, fields] = useForm({
    id: "search-form",
    defaultValue: { q },
    constraint: getZodConstraint(searchSchema),
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: searchSchema });
    },
  });

  return (
    <SearchForm
      formProps={getFormProps(form)}
      inputProps={{
        ...getInputProps(fields.q, { type: "search" }),
        ref: inputRef,
        onChange: (e) => setTyped(e.target.value.trim()),
      }}
      loading={fetching}
      history={typed ? [] : history}
      onRemoveHistory={remove}
      onClearHistory={clear}
      suggestions={typed ? (suggestions ?? []) : []}
      suggestionsLoading={typed !== "" && (typed !== debounced || isLoading)}
    />
  );
};
