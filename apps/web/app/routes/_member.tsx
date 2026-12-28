import { Outlet } from "react-router";

import { memberRequiredMiddleware } from "@/app/middlewares/auth";

import type { Route } from "./+types/_member";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export default function Member() {
  return <Outlet />;
}
