import type { Did } from "@atproto/did";
import type { Handle } from "@repo/common/domain";

export type ProfileDto = {
  accountDid: Did;
  handle: Handle | null;
  displayName: string | null;
  description: string | null;
  avatarCid: string | null;
  bannerCid: string | null;
  createdAt: Date | null;
  indexedAt: Date;
  status: "active" | "deactivated" | "deleted" | "suspended" | "takendown";
};
