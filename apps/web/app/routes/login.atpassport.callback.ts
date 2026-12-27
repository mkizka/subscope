import { redirect } from "react-router";

import { loginFailedPath } from "@/app/lib/login-failed-path";
import { di } from "@/app/server/di";

import type { Route } from "./+types/login.atpassport.callback";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const result = await di.atPassport.finish(
    request.url,
    request.headers.get("Cookie"),
  );
  if (!result) {
    return redirect("/login");
  }
  try {
    return redirect(
      await di.oauthClient.authorize(result.handle, {
        readonly: result.readonly,
        register: result.register,
      }),
    );
  } catch {
    return redirect(loginFailedPath(result.register));
  }
};
