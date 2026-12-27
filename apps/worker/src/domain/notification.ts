import type { Did } from "@atproto/did";

export type Notification = {
  recordUri: string;
  recipientDid: Did;
  authorDid: Did;
  reason: "like" | "repost" | "follow" | "mention" | "reply" | "quote";
  reasonSubject: string | null;
  sortAt: Date;
};
