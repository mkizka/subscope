import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.timeline";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const latest = searchParams.has("latest");
  const timeline = await di.getTimelineUseCase
    .execute(context.get(didContext), { cursor, latest })
    .catch((e: unknown) => {
      di.loggerManager
        .createLogger("api.timeline")
        .error(e, "Failed to get timeline");
      throw data("タイムラインの取得に失敗しました", { status: 500 });
    });
  return data(timeline);
};
