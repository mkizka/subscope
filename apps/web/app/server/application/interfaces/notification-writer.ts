import type { DatetimeString } from "@atproto/syntax";

export interface INotificationWriter {
  updateSeen: (did: string, seenAt: DatetimeString) => Promise<void>;
}
