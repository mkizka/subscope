import { data } from "react-router";

import { getAgent } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.me";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const agent = await getAgent(request);
  if (!agent) return data(null);
  return data(await di.getMeUseCase.execute(agent.assertDid));
};
