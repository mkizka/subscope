import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { fetchJson } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.backfill-status";

import { BackfillBanner } from "./backfill-banner";

type BackfillStatusResponse = Awaited<ReturnType<typeof loader>>["data"];

const fetchBackfillStatus = () =>
  fetchJson<BackfillStatusResponse>("/api/backfill-status");

const isFinished = (data?: BackfillStatusResponse) =>
  data?.status === "completed";

export function BackfillBannerContainer() {
  const queryClient = useQueryClient();
  const [wasUnfinished, setWasUnfinished] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const { data } = useQuery({
    queryKey: ["backfill-status"],
    queryFn: fetchBackfillStatus,
    refetchInterval: (query) => (isFinished(query.state.data) ? false : 30_000),
  });

  if (!data || dismissed) return null;
  if (!isFinished(data) && !wasUnfinished) setWasUnfinished(true);
  if (isFinished(data) && !wasUnfinished) return null;

  return (
    <BackfillBanner
      status={data.status === "completed" ? "done" : data.status}
      onRefresh={() => {
        void queryClient.invalidateQueries({ queryKey: ["timeline"] });
        setDismissed(true);
      }}
    />
  );
}
