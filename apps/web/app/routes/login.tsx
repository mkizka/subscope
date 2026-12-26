import { parseWithZod } from "@conform-to/zod/v4";
import { data, redirect, useLocation } from "react-router";

import { inviteCodeSchema } from "@/app/features/login/invite-code-form-container";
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
  if (step === "register") {
    if (!agent) throw redirect("/login");
    const result = await di.registerAccountUseCase.execute(agent.assertDid);
    if (result === "registered") {
      throw redirect("/");
    }
    if (result === "failed") {
      throw new Error("Failed to register account");
    }
    return data({
      step: "full",
      policy: undefined,
      loginError: undefined,
      inviteCodeError: undefined,
    } as const);
  }
  const error = new URL(request.url).searchParams.get("error");
  return data({
    step,
    policy:
      step === "login" ? await di.getRegistrationPolicyUseCase() : undefined,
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
  const submission = parseWithZod(formData, { schema: inviteCodeSchema });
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
  const location = useLocation();
  return (
    <LoginPage
      step={loaderData.step}
      defaultTab={
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        location.state?.tab === "register" ? "register" : undefined
      }
      loginError={loaderData.loginError}
      inviteCodeError={loaderData.inviteCodeError}
      policy={loaderData.policy}
    />
  );
}
