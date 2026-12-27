import { redirect } from "react-router";

import { loginFailedPath } from "@/app/lib/login-failed-path";
import { di } from "@/app/server/di";

import type { Route } from "./+types/oauth.callback";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const result = await di.oauthCallbackUseCase.execute(
    new URL(request.url).searchParams,
  );
  if (result.did === null) {
    return redirect(result.returnTo ?? loginFailedPath(result.register));
  }
  return redirect(
    result.invalidInviteCode
      ? "/login?error=invalid_invite_code"
      : (result.returnTo ?? "/login"),
    {
      headers: {
        "Set-Cookie": await di.cookieSessionStorage.commit(
          request.headers.get("Cookie"),
          result.did,
        ),
      },
    },
  );
};
