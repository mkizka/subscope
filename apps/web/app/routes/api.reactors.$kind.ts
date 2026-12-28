import { AtUri, isAtIdentifierString, isValidRecordKey } from "@atproto/syntax";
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
  const searchParams = new URL(request.url).searchParams;
  const handle = searchParams.get("handle");
  const rkey = searchParams.get("rkey");
  if (
    (kind !== "liked-by" && kind !== "reposted-by") ||
    !isAtIdentifierString(handle) ||
    !isValidRecordKey(rkey)
  ) {
    throw data("ページが見つかりません", { status: 404 });
  }
  const accounts = await di.getReactorsUseCase.execute(
    context.get(didContext),
    {
      uri: AtUri.make(handle, "app.bsky.feed.post", rkey).toString(),
      kind,
      cursor: searchParams.get("cursor") ?? undefined,
    },
  );
  return data(accounts);
};
