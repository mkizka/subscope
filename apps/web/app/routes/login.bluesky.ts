import { redirect } from "react-router";

import { loginFailedPath } from "@/app/lib/login-failed-path";
import { di } from "@/app/server/di";

import type { Route } from "./+types/login.bluesky";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url);
  try {
    return redirect(
      await di.oauthClient.authorizeWithBluesky({
        readonly: searchParams.get("readonly") === "on",
      }),
    );
  } catch {
    return redirect(loginFailedPath);
  }
};
