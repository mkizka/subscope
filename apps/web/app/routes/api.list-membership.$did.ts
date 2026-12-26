import { isValidDid } from "@atproto/syntax";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.list-membership.$did";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({
  params,
  request,
  context,
}: Route.LoaderArgs) => {
  if (!isValidDid(params.did)) {
    throw data("ユーザーが見つかりません", { status: 404 });
  }
  const { searchParams } = new URL(request.url);
  return data(
    await di.getListMembershipUseCase.execute(context.get(didContext), {
      subjectDid: params.did,
      cursor: searchParams.get("cursor") ?? undefined,
    }),
  );
};
