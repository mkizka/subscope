import { useQuery } from "@tanstack/react-query";

import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.profile.$handle";

type ProfileResponse = Awaited<ReturnType<typeof loader>>["data"];

export function useProfile(handle: string) {
  return useQuery({
    queryKey: ["profile", handle],
    queryFn: () => fetchJson<ProfileResponse>(`/api/profile/${handle}`),
    throwOnError: isLoadError,
  }).data;
}
