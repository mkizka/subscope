import { parseWithZod } from "@conform-to/zod/v4";
import { data, redirect } from "react-router";

import { loginSchema } from "@/app/features/login/login-form-container";
import { loginFailedPath } from "@/app/lib/login-failed-path";
import { di } from "@/app/server/di";

import type { Route } from "./+types/oauth.login";

export const loader = () => {
  throw new Response(null, { status: 405 });
};

export const action = async ({ request }: Route.ActionArgs) => {
  const formData = await request.formData();

  const submission = parseWithZod(formData, { schema: loginSchema });
  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  try {
    return redirect(
      await di.oauthClient.authorize(submission.value.identifier, {
        register: submission.value.register,
        inviteCode: submission.value.inviteCode,
        readonly: submission.value.readonly,
      }),
    );
  } catch {
    return redirect(loginFailedPath(submission.value.register));
  }
};
