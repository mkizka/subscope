import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { SearchPage } from "@/app/pages/client/search-page";

import type { Route } from "./+types/search";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "検索 - Subscope" }];
}

export default function Search() {
  return <SearchPage />;
}
