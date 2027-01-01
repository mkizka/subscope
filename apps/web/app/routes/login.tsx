import { redirect } from "react-router";

import { getAgent } from "@/app/middlewares/auth";
import { LoginPage } from "@/app/pages/client/login-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/login";

export function meta() {
  return [{ title: "ログイン - Subscope" }];
}

export const loader = async ({ request }: Route.LoaderArgs) => {
  const agent = await getAgent(request);
  if (agent) {
    throw redirect("/");
  }
  const { searchParams } = new URL(request.url);
  return {
    initialized: await di.checkInitializedUseCase.execute(),
    policy: await di.getRegistrationPolicyUseCase.execute(),
    loginError:
      searchParams.get("error") === "auth_failed"
        ? "ログインできませんでした。ハンドルを確認して、もう一度お試しください"
        : undefined,
    termsUrl: di.env.TERMS_URL,
  };
};

export default function Login({ loaderData }: Route.ComponentProps) {
  return (
    <LoginPage
      initialized={loaderData.initialized}
      loginError={loaderData.loginError}
      policy={loaderData.policy}
      termsUrl={loaderData.termsUrl}
    />
  );
}
