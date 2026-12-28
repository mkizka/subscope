import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { MyListsPage } from "@/app/pages/client/my-lists-page";

import type { Route } from "./+types/lists";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "リスト - Subscope" }];
}

export default function Lists() {
  return <MyListsPage />;
}
