import { isAtIdentifierString } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import type { ProfileTab } from "@/app/server/application/dto/account";
import { di } from "@/app/server/di";
import { rethrowAsNotFound } from "@/app/server/not-found";

import type { Route } from "./+types/api.profile.$handle.posts";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

const toTab = (value: string | null): ProfileTab =>
  value === "replies" ||
  value === "media" ||
  value === "video" ||
  value === "likes"
    ? value
    : "posts";

export const loader = async ({
  params,
  request,
  context,
}: Route.LoaderArgs) => {
  if (!isAtIdentifierString(params.handle)) {
    throw data("ユーザーが見つかりません", { status: 404 });
  }
  const searchParams = new URL(request.url).searchParams;
  const posts = await di.getProfilePostsUseCase
    .execute(context.get(didContext), {
      account: params.handle,
      tab: toTab(searchParams.get("tab")),
      cursor: searchParams.get("cursor") ?? undefined,
    })
    .catch(rethrowAsNotFound);
  return data(posts);
};
