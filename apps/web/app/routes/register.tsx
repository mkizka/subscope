import { parseWithZod } from "@conform-to/zod/v4";
import { data, redirect } from "react-router";

import { registerSchema } from "@/app/features/login/register-form-container";
import { getAgent } from "@/app/middlewares/auth";
import { RegisterPage } from "@/app/pages/client/register-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/register";

export function meta() {
  return [{ title: "サーバー登録 - Subscope" }];
}

export const loader = async ({ request }: Route.LoaderArgs) => {
  const agent = await getAgent(request);
  if (!agent) {
    throw redirect("/login");
  }
  const isMember = await di.checkMemberUseCase.execute(agent.assertDid);
  if (isMember) {
    throw redirect("/");
  }
  return {
    policy: await di.getRegistrationPolicyUseCase.execute(),
    termsUrl: di.env.TERMS_URL,
  };
};

export const action = async ({ request }: Route.ActionArgs) => {
  const agent = await getAgent(request);
  if (!agent) {
    throw redirect("/login");
  }

  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: registerSchema.partial(),
  });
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
      return redirect("/register");
    case "failed":
      return data(
        submission.reply({
          formErrors: ["登録に失敗しました。もう一度お試しください"],
        }),
        { status: 500 },
      );
  }
};

export default function Register({ loaderData }: Route.ComponentProps) {
  return (
    <RegisterPage policy={loaderData.policy} termsUrl={loaderData.termsUrl} />
  );
}
