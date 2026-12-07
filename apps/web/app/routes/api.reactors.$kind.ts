import { AtUri } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.reactors.$kind";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({
  params,
  request,
  context,
}: Route.LoaderArgs) => {
  const { kind } = params;
  if (kind !== "liked-by" && kind !== "reposted-by") {
    throw data("ページが見つかりません", { status: 404 });
  }
  const searchParams = new URL(request.url).searchParams;
  const accounts = await Promise.resolve()
    .then(() =>
      di.getReactorsUseCase.execute(context.get(didContext), {
        uri: AtUri.make(
          searchParams.get("handle") ?? "",
          "app.bsky.feed.post",
          searchParams.get("rkey") ?? "",
        ).toString(),
        kind,
        cursor: searchParams.get("cursor") ?? undefined,
      }),
    )
    .catch(() => null);
  if (!accounts) {
    throw data("一覧の取得に失敗しました", { status: 500 });
  }
  return data(accounts);
};
