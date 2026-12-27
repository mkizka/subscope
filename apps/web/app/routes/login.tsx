import { parseWithZod } from "@conform-to/zod/v4";
import { data, redirect } from "react-router";

import { registerSchema } from "@/app/features/login/register-form-container";
import { getAgent } from "@/app/middlewares/auth";
import { LoginPage } from "@/app/pages/client/login-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/login";

export function meta() {
  return [{ title: "ログイン - Subscope" }];
}

export const loader = async ({ request }: Route.LoaderArgs) => {
  const agent = await getAgent(request);
  const step = await di.getLoginStepUseCase.execute(agent?.assertDid ?? null);
  if (step === "member") {
    throw redirect("/");
  }
  const { searchParams } = new URL(request.url);
  const error = searchParams.get("error");
  return data({
    step,
    tab: searchParams.get("tab") === "login" ? "login" : "register",
    handle:
      agent && step === "confirm"
        ? await di.oauthClient.getHandle(agent.assertDid)
        : undefined,
    policy: await di.getRegistrationPolicyUseCase(),
    loginError:
      error === "auth_failed"
        ? "ログインできませんでした。ハンドルを確認して、もう一度お試しください"
        : undefined,
    inviteCodeError:
      error === "invalid_invite_code"
        ? "招待コードが無効または期限切れです"
        : undefined,
  } as const);
};

export const action = async ({ request }: Route.ActionArgs) => {
  const agent = await getAgent(request);
  if (!agent) {
    throw redirect("/login");
  }

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema: registerSchema });
  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  const result = await di.registerAccountUseCase.execute(
    agent.assertDid,
    submission.value.inviteCode,
  );
  switch (result) {
    case "registered":
      return redirect("/");
    case "invalidInviteCode":
      return data(
        submission.reply({
          formErrors: ["招待コードが無効または期限切れです"],
        }),
        { status: 400 },
      );
    case "memberLimitReached":
      return redirect("/login");
    case "failed":
      return data(
        submission.reply({
          formErrors: ["登録に失敗しました。もう一度お試しください"],
        }),
        { status: 500 },
      );
  }
};

export default function Login({ loaderData }: Route.ComponentProps) {
  return (
    <LoginPage
      step={loaderData.step}
      handle={loaderData.handle}
      defaultTab={loaderData.tab}
      loginError={loaderData.loginError}
      inviteCodeError={loaderData.inviteCodeError}
      policy={loaderData.policy}
    />
  );
}
