import { redirect } from "react-router";

import { cachedClientLoader } from "@/app/lib/loader-cache";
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
    const step = await di.getLoginStepUseCase.execute(null);
    if (step === "setup") {
      throw redirect("/login");
    }
  },
];

export const loader = async ({ request }: Route.LoaderArgs) => ({
  guest: !(await getAgent(request)),
});

export const clientLoader = cachedClientLoader<typeof loader>();

export default function Home({ loaderData }: Route.ComponentProps) {
  return <TimelinePage guest={loaderData.guest} />;
}
