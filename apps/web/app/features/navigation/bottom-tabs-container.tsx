import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.notifications.unread-count";

import { BottomTabs } from "./bottom-tabs";
import { useMe } from "./side-nav-container";

type UnreadCountResponse = Awaited<ReturnType<typeof loader>>["data"];

export function BottomTabsContainer() {
  const me = useMe();
  const { data } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () =>
      fetchJson<UnreadCountResponse>("/api/notifications/unread-count"),
  });

  return (
    <BottomTabs profileId={me?.profileId} unreadCount={data?.count ?? 0} />
  );
}
