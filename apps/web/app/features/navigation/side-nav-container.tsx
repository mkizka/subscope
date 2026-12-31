import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/app/lib/fetch-json";
import { useServerDid } from "@/app/lib/use-server-did";
import type { loader } from "@/app/routes/api.me";

import { SideNav } from "./side-nav";

type MeResponse = Awaited<ReturnType<typeof loader>>["data"];

const fetchMe = () => fetchJson<MeResponse>("/api/me");

export const meQueryOptions = {
  queryKey: ["me"],
  queryFn: fetchMe,
};

export function useMe() {
  const { data } = useQuery(meQueryOptions);
  if (!data) return undefined;
  return {
    ...data,
    profileId: data.handle === "handle.invalid" ? data.did : data.handle,
  };
}

export function SideNavContainer() {
  const me = useMe();
  const serverDid = useServerDid();

  return (
    <SideNav
      serverDid={serverDid}
      profileId={me?.profileId}
      avatarUrl={me?.avatarUrl}
      handle={me?.handle}
      isAdmin={me?.isAdmin}
    />
  );
}
