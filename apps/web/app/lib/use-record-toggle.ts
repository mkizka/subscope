import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "./fetch-json";

export function useRecordToggle(
  url: string,
  { params, viewerUri }: { params: Record<string, string>; viewerUri?: string },
) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (recordUri: string) =>
      fetchJson<{ uri: string | null }>(url, {
        method: "POST",
        body: new URLSearchParams({ ...params, recordUri }),
      }).catch(() => ({ uri: recordUri })),
    onSuccess: () => void queryClient.invalidateQueries(),
  });
  const recordUri = (mutation.data ? mutation.data.uri : viewerUri) ?? "";
  return {
    active: mutation.isPending ? !mutation.variables : !!recordUri,
    busy: mutation.isPending,
    toggle: () => {
      if (!mutation.isPending) mutation.mutate(recordUri);
    },
  };
}
