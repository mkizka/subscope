import { data } from "react-router";

import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { ReactorsPage } from "@/app/pages/client/reactors-page";

import type { Route } from "./+types/$handle_.post.$rkey_.$kind";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export function loader({ params: { kind } }: Route.LoaderArgs) {
  if (kind !== "liked-by" && kind !== "reposted-by") {
    throw data("ページが見つかりません", { status: 404 });
  }
  return { kind } as const;
}

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

const titles = { "liked-by": "いいね", "reposted-by": "リポスト" };

export function meta({ params }: Route.MetaArgs) {
  const title =
    params.kind === "liked-by" ? titles["liked-by"] : titles["reposted-by"];
  return [{ title: `${title} - Subscope` }];
}

export default function Reactors({ params, loaderData }: Route.ComponentProps) {
  return (
    <ReactorsPage
      handle={params.handle}
      rkey={params.rkey}
      kind={loaderData.kind}
    />
  );
}
