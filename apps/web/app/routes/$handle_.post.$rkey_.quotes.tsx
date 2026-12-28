import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { QuotesPage } from "@/app/pages/client/quotes-page";

import type { Route } from "./+types/$handle_.post.$rkey_.quotes";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "引用 - Subscope" }];
}

export default function Quotes({ params }: Route.ComponentProps) {
  return <QuotesPage handle={params.handle} rkey={params.rkey} />;
}
