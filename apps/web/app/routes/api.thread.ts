import { AtUri } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.thread";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const params = new URL(request.url).searchParams;
  const thread = await Promise.resolve()
    .then(() =>
      di.getThreadUseCase.execute(
        context.get(didContext),
        AtUri.make(
          params.get("handle") ?? "",
          "app.bsky.feed.post",
          params.get("rkey") ?? "",
        ).toString(),
      ),
    )
    .catch(() => null);
  if (!thread) {
    throw data("投稿が見つかりません", { status: 404 });
  }
  return data(thread);
};
