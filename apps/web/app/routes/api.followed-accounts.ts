import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.followed-accounts";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ context, request }: Route.LoaderArgs) => {
  const q = new URL(request.url).searchParams.get("q") || undefined;
  return data(
    await di.getFollowedAccountsUseCase.execute(context.get(didContext), q),
  );
};
