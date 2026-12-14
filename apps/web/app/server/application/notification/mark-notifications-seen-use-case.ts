import type { DatetimeString } from "@atproto/syntax";

import type { INotificationWriter } from "@/app/server/application/interfaces/notification-writer";

export interface IMarkNotificationsSeenUseCase {
  execute: (did: string, seenAt: DatetimeString) => Promise<void>;
}

export const markNotificationsSeenUseCaseFactory = ({
  notificationWriter,
}: {
  notificationWriter: INotificationWriter;
}): IMarkNotificationsSeenUseCase => ({
  execute: (did, seenAt) => notificationWriter.updateSeen(did, seenAt),
});
