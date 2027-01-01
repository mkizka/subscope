import { redirect } from "react-router";

import { useIsGuest } from "@/app/lib/use-is-guest";
import { getAgent, memberRequiredMiddleware } from "@/app/middlewares/auth";
import { TimelinePage } from "@/app/pages/client/timeline-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/_index";

export function meta() {
  return [
    { title: "Subscope - 省ストレージなBluesky互換AppView" },
    {
      name: "description",
      content: "Tapを利用して省ストレージを目指したBluesky互換のAppView",
    },
  ];
}

export const middleware: Route.MiddlewareFunction[] = [
  async (args) => {
    const guest =
      args.request.method === "GET" && !(await getAgent(args.request));
    if (!guest) {
      await memberRequiredMiddleware(args);
      return;
    }
    const initialized = await di.checkInitializedUseCase.execute();
    if (!initialized) {
      throw redirect("/login");
    }
  },
];

export default function Home() {
  return <TimelinePage guest={useIsGuest()} />;
}
