import { data } from "react-router";

import { getAgent } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.local-timeline";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const latest = searchParams.has("latest");
  const agent = await getAgent(request);
  const timeline = await di.getLocalTimelineUseCase
    .execute(agent?.assertDid ?? null, { cursor, latest })
    .catch((e: unknown) => {
      di.loggerManager
        .createLogger("api.local-timeline")
        .error(e, "Failed to get local timeline");
      throw data("ローカルタイムラインの取得に失敗しました", { status: 500 });
    });
  return data(timeline);
};
