import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { ListPage } from "@/app/pages/client/list-page";

import type { Route } from "./+types/$handle_.lists_.$rkey";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "リスト - Subscope" }];
}

export default function List({ params }: Route.ComponentProps) {
  return <ListPage handle={params.handle} rkey={params.rkey} />;
}
