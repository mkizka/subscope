import type { Did } from "@atproto/did";

export type FeedItem = {
  uri: string;
  cid: string;
  type: "post" | "repost";
  subjectUri: string | null;
  accountDid: Did;
  sortAt: Date;
};
