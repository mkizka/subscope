import { isAtUriString } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.list-posts";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url);
  const listUri = searchParams.get("listUri");
  if (!listUri || !isAtUriString(listUri)) {
    throw data("リストの指定が不正です", { status: 400 });
  }
  return data(
    await di.getListPostsUseCase.execute(context.get(didContext), {
      listUri,
      cursor: searchParams.get("cursor") ?? undefined,
    }),
  );
};
