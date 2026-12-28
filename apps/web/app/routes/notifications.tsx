import { cachedClientLoader } from "@/app/lib/loader-cache";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { NotificationsPage } from "@/app/pages/client/notifications-page";

import type { Route } from "./+types/notifications";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => null;

export const clientLoader = cachedClientLoader<typeof loader>();

export const shouldRevalidate = () => false;

export function meta() {
  return [{ title: "通知 - Subscope" }];
}

export default function Notifications() {
  return <NotificationsPage />;
}
