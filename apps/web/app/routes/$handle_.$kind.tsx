import { data } from "react-router";

import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { FollowListPage } from "@/app/pages/client/follow-list-page";

import type { Route } from "./+types/$handle_.$kind";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export function loader({ params: { kind } }: Route.LoaderArgs) {
  if (kind !== "follows" && kind !== "followers") {
    throw data("ページが見つかりません", { status: 404 });
  }
  return { kind } as const;
}

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

const titles = { follows: "フォロー", followers: "フォロワー" };

export function meta({ params }: Route.MetaArgs) {
  const title = titles[params.kind === "followers" ? "followers" : "follows"];
  return [{ title: `${title} @${params.handle} - Subscope` }];
}

export default function FollowList({
  params,
  loaderData,
}: Route.ComponentProps) {
  return <FollowListPage handle={params.handle} kind={loaderData.kind} />;
}
