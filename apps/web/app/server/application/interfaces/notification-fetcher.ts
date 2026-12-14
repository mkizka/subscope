import type { AtUriString } from "@atproto/syntax";
import type { Notification } from "@repo/client/app/bsky/notification/listNotifications";

export interface INotificationFetcher {
  findMany: (
    did: string,
    cursor?: string,
  ) => Promise<{ notifications: Notification[]; cursor?: string }>;
  findPostTexts: (
    did: string,
    uris: AtUriString[],
  ) => Promise<Record<string, unknown>>;
  countUnread: (did: string) => Promise<{ count: number }>;
}
