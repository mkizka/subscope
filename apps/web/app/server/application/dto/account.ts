import type { DidString } from "@atproto/syntax";

import type { BackfillStatus } from "@/app/lib/backfill-status";

export type ProfileTab = "posts" | "replies" | "media" | "video" | "likes";

export type AccountDto = {
  did: string;
  handle: string;
  displayName?: string;
  avatarUrl?: string;
  labels?: string[];
  description?: string;
  backfillStatus?: BackfillStatus;
};

export type ProfileDto = {
  did: DidString;
  handle: string;
  displayName?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  labels?: string[];
  description?: string;
  links?: { uri: string; url: string; title?: string; iconUrl?: string }[];
  followsCount: number;
  followersCount: number;
  viewerFollowing?: string;
  viewerFollowedBy?: boolean;
  knownFollowers?: { count: number; followers: AccountDto[] };
};

export type FollowListDto = {
  accounts: AccountDto[];
  cursor?: string;
};
