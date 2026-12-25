import type { INotificationFetcher } from "@/app/server/application/interfaces/notification-fetcher";

export const countUnreadNotificationsUseCaseFactory = ({
  notificationFetcher,
}: {
  notificationFetcher: INotificationFetcher;
}) => ({
  execute: (did: string) => notificationFetcher.countUnread(did),
});
