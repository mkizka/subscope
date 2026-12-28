import { AtUri } from "@atproto/syntax";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
import { hasSensitiveLabel } from "@/app/lib/sensitive-labels";
import type { loader } from "@/app/routes/api.notifications";

import { NotificationPanel } from "./notification-panel";
import { PushPromptContainer } from "./push-prompt-container";

type NotificationsResponse = Awaited<ReturnType<typeof loader>>["data"];

function fetchNotifications(cursor?: string) {
  const params = new URLSearchParams();
  if (cursor) {
    params.set("cursor", cursor);
  }
  return fetchJson<NotificationsResponse>(
    `/api/notifications?${params.toString()}`,
  );
}

const maybeString = (value: unknown) =>
  typeof value === "string" ? value : undefined;

const postPath = (uri: string) => {
  const { host, rkey } = new AtUri(uri);
  return `/${host}/post/${rkey}`;
};

const notificationPath = ({
  uri,
  reason,
  reasonSubject,
  author,
}: NotificationsResponse["notifications"][number]) => {
  if (["reply", "quote", "mention"].includes(reason)) return postPath(uri);
  if (reasonSubject) return postPath(reasonSubject);
  return `/${author.handle}`;
};

export function NotificationPanelContainer() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ["notifications"],
    queryFn: ({ pageParam }) => fetchNotifications(pageParam),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    throwOnError: isLoadError,
  });
  const { mutate: markSeen } = useMutation({
    mutationFn: (seenAt: string) =>
      fetchJson("/api/notifications", {
        method: "POST",
        body: JSON.stringify({ seenAt }),
      }),
  });
  const ref = useRef<HTMLDivElement>(null);
  const latest = data?.pages[0]?.notifications[0];

  useEffect(() => {
    if (!latest || latest.isRead || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      markSeen(latest.indexedAt);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [latest, markSeen]);

  const notifications = (data?.pages ?? []).flatMap((page) =>
    page.notifications.map((notification) => ({
      uri: notification.uri,
      authorName: notification.author.displayName ?? notification.author.handle,
      authorHandle: notification.author.handle,
      avatarUrl: hasSensitiveLabel(
        notification.author.labels?.map(({ val }) => val),
      )
        ? undefined
        : notification.author.avatar,
      reason: notification.reason,
      text: ["reply", "quote", "mention"].includes(notification.reason)
        ? maybeString(notification.record.text)
        : maybeString(page.subjectTexts[notification.reasonSubject ?? ""]),
      isRead: notification.isRead,
      path: notificationPath(notification),
    })),
  );

  return (
    <div ref={ref}>
      <NotificationPanel
        pushPrompt={<PushPromptContainer />}
        notifications={notifications}
        onLoadMore={() => void fetchNextPage({ cancelRefetch: false })}
        hasNextPage={hasNextPage && !isFetchingNextPage}
        loadMoreFailed={isFetchNextPageError && !isFetchingNextPage}
        isLoading={isLoading}
      />
    </div>
  );
}
