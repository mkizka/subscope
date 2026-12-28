import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { ThreadPage } from "@/app/pages/client/thread-page";

import type { Route } from "./+types/$handle_.post.$rkey";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "スレッド - Subscope" }];
}

export default function Thread({ params }: Route.ComponentProps) {
  return <ThreadPage handle={params.handle} rkey={params.rkey} />;
}
