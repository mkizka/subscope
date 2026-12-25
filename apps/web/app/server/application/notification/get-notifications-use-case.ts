import type { Notification } from "@repo/client/app/bsky/notification/listNotifications";

import type { INotificationFetcher } from "@/app/server/application/interfaces/notification-fetcher";

export const getNotificationsUseCaseFactory = ({
  notificationFetcher,
}: {
  notificationFetcher: INotificationFetcher;
}) => ({
  async execute(
    did: string,
    cursor?: string,
  ): Promise<{
    notifications: Notification[];
    cursor?: string;
    subjectTexts: Record<string, unknown>;
  }> {
    const { notifications, cursor: nextCursor } =
      await notificationFetcher.findMany(did, cursor);
    const subjectUris = [
      ...new Set(
        notifications.flatMap((notification) =>
          ["like", "repost"].includes(notification.reason) &&
          notification.reasonSubject
            ? [notification.reasonSubject]
            : [],
        ),
      ),
    ];
    return {
      notifications,
      cursor: nextCursor,
      subjectTexts: await notificationFetcher.findPostTexts(did, subjectUris),
    };
  },
});
