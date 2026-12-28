import { AtUri, isAtIdentifierString, isValidRecordKey } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.quotes";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const params = new URL(request.url).searchParams;
  const handle = params.get("handle");
  const rkey = params.get("rkey");
  if (!isAtIdentifierString(handle) || !isValidRecordKey(rkey)) {
    throw data("ページが見つかりません", { status: 404 });
  }
  const quotes = await di.getQuotesUseCase.execute(context.get(didContext), {
    uri: AtUri.make(handle, "app.bsky.feed.post", rkey).toString(),
    cursor: params.get("cursor") ?? undefined,
  });
  return data(quotes);
};
