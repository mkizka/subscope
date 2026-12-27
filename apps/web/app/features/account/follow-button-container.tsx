import { isValidDid } from "@atproto/syntax";
import { z } from "zodV4";

import { useRecordToggle } from "@/app/lib/use-record-toggle";

import { FollowButton } from "./follow-button";

export const followSchema = z.object({
  did: z.string().refine(isValidDid),
  recordUri: z.string().optional(),
});

type Props = {
  did: string;
  viewerFollowing?: string;
};

export function FollowButtonContainer({ did, viewerFollowing }: Props) {
  const { active, busy, toggle } = useRecordToggle("/api/follows", {
    params: { did },
    viewerUri: viewerFollowing,
    refetchType: "active",
  });
  return <FollowButton following={active} busy={busy} onClick={toggle} />;
}
