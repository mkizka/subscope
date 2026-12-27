import {
  type MutationState,
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";

import { fetchJson } from "./fetch-json";

type ToggleResponse = { uri: string | null };

export function useRecordToggle(
  url: string,
  {
    params,
    viewerUri,
    refetchType,
  }: {
    params: Record<string, string>;
    viewerUri?: string;
    refetchType: "active" | "none";
  },
) {
  const queryClient = useQueryClient();
  const mutationKey = [url, params];
  const { mutate } = useMutation({
    mutationKey,
    mutationFn: (recordUri: string) =>
      fetchJson<ToggleResponse>(url, {
        method: "POST",
        body: new URLSearchParams({ ...params, recordUri }),
      }).catch(() => ({ uri: recordUri })),
    onSuccess: () => void queryClient.invalidateQueries({ refetchType }),
  });
  const latest = useMutationState<MutationState<ToggleResponse, Error, string>>(
    { filters: { mutationKey, exact: true } },
  ).at(-1);
  const busy = latest?.status === "pending";
  const recordUri = (latest?.data ? latest.data.uri : viewerUri) ?? "";
  return {
    active: busy ? !latest.variables : !!recordUri,
    busy,
    toggle: () => {
      if (!busy) mutate(recordUri);
    },
  };
}
