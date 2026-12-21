import { isAtIdentifierString } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";
import { rethrowAsNotFound } from "@/app/server/not-found";

import type { Route } from "./+types/api.profile.$handle.$kind";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({
  params,
  request,
  context,
}: Route.LoaderArgs) => {
  const { handle, kind } = params;
  if (
    !isAtIdentifierString(handle) ||
    (kind !== "follows" && kind !== "followers")
  ) {
    throw data("ページが見つかりません", { status: 404 });
  }
  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter");
  const list = await di.getFollowListUseCase
    .execute(context.get(didContext), {
      account: handle,
      kind,
      filter: filter === "member" || filter === "known" ? filter : undefined,
      cursor: searchParams.get("cursor") ?? undefined,
    })
    .catch(rethrowAsNotFound);
  return data(list);
};
