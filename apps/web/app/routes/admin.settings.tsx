import { parseWithZod } from "@conform-to/zod/v4";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { registrationPolicySchema } from "@/app/features/admin/registration-policy-form-container";
import { ServerSettingsPage } from "@/app/pages/admin/server-settings-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/admin.settings";

export const loader = async () => {
  return data({ policy: await di.getRegistrationPolicyUseCase.execute() });
};

export const action = async ({ request, context }: Route.ActionArgs) => {
  const submission = parseWithZod(await request.formData(), {
    schema: registrationPolicySchema,
  });
  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }
  await di.updateRegistrationPolicyUseCase.execute(
    context.get(didContext),
    submission.value,
  );
  return data(submission.reply());
};

export default function AdminSettings({ loaderData }: Route.ComponentProps) {
  return <ServerSettingsPage policy={loaderData.policy} />;
}
