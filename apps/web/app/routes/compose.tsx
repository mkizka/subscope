import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { ComposePage } from "@/app/pages/client/compose-page";

import type { Route } from "./+types/compose";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "投稿 - Subscope" }];
}

export default function Compose() {
  return <ComposePage />;
}
