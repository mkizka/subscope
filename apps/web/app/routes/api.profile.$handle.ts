import { isAtIdentifierString } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";
import { rethrowAsNotFound } from "@/app/server/not-found";

import type { Route } from "./+types/api.profile.$handle";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ params, context }: Route.LoaderArgs) => {
  if (!isAtIdentifierString(params.handle)) {
    throw data("ユーザーが見つかりません", { status: 404 });
  }
  const profile = await di.getProfileUseCase
    .execute(context.get(didContext), params.handle)
    .catch(rethrowAsNotFound);
  return data(profile);
};
