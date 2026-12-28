import { Outlet, redirect } from "react-router";

import { memberRequiredMiddleware } from "@/app/middlewares/auth";

import type { Route } from "./+types/_member";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const clientMiddleware: Route.ClientMiddlewareFunction[] = [
  () => {
    if ("guest" in document.documentElement.dataset) {
      throw redirect("/login");
    }
  },
];

export default function Member() {
  return <Outlet />;
}
