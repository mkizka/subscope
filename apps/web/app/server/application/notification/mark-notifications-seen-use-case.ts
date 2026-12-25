import type { DatetimeString } from "@atproto/syntax";

import type { INotificationWriter } from "@/app/server/application/interfaces/notification-writer";

export const markNotificationsSeenUseCaseFactory = ({
  notificationWriter,
}: {
  notificationWriter: INotificationWriter;
}) => ({
  execute: (did: string, seenAt: DatetimeString) =>
    notificationWriter.updateSeen(did, seenAt),
});
