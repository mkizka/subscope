import { FollowListPage } from "@/app/pages/client/follow-list-page";

import type { Route } from "./+types/_member.$handle_.follows";

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `フォロー @${params.handle} - Subscope` }];
}

export default function Follows({ params }: Route.ComponentProps) {
  return <FollowListPage handle={params.handle} kind="follows" />;
}
