import { data } from "react-router";

import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.server-members";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request }: Route.LoaderArgs) => {
  const q = new URL(request.url).searchParams.get("q") || undefined;
  return data(await di.getServerMembersUseCase.execute(q));
};
