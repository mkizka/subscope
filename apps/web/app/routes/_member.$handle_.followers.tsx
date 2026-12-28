import { FollowListPage } from "@/app/pages/client/follow-list-page";

import type { Route } from "./+types/_member.$handle_.followers";

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `フォロワー @${params.handle} - Subscope` }];
}

export default function Followers({ params }: Route.ComponentProps) {
  return <FollowListPage handle={params.handle} kind="followers" />;
}
