import type { INotificationFetcher } from "@/app/server/application/interfaces/notification-fetcher";

export interface ICountUnreadNotificationsUseCase {
  execute: (did: string) => Promise<{ count: number }>;
}

export const countUnreadNotificationsUseCaseFactory = ({
  notificationFetcher,
}: {
  notificationFetcher: INotificationFetcher;
}): ICountUnreadNotificationsUseCase => ({
  execute: (did) => notificationFetcher.countUnread(did),
});
