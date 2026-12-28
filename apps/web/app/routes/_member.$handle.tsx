import { data } from "react-router";

import { ProfilePage } from "@/app/pages/client/profile-page";

import type { Route } from "./+types/_member.$handle";

export const middleware: Route.MiddlewareFunction[] = [
  ({ params: { handle } }) => {
    if (!handle.includes(".") && !handle.startsWith("did:")) {
      throw data("ページが見つかりません", { status: 404 });
    }
  },
];

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `@${params.handle} - Subscope` }];
}

export default function Profile({ params }: Route.ComponentProps) {
  return <ProfilePage handle={params.handle} />;
}
