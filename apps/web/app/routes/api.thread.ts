import { AtUri, isAtIdentifierString, isValidRecordKey } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";
import { rethrowAsNotFound } from "@/app/server/not-found";

import type { Route } from "./+types/api.thread";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const params = new URL(request.url).searchParams;
  const handle = params.get("handle");
  const rkey = params.get("rkey");
  if (!isAtIdentifierString(handle) || !isValidRecordKey(rkey)) {
    throw data("投稿が見つかりません", { status: 404 });
  }
  const thread = await di.getThreadUseCase
    .execute(
      context.get(didContext),
      AtUri.make(handle, "app.bsky.feed.post", rkey).toString(),
    )
    .catch(rethrowAsNotFound);
  if (!thread) {
    throw data("投稿が見つかりません", { status: 404 });
  }
  return data(thread);
};
