import { CheckIcon } from "lucide-react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import type { RegistrationPolicy } from "@/app/features/admin/registration-policy-form";
import { LoginLayout } from "@/app/features/login/login-layout";
import { RegisterFormContainer } from "@/app/features/login/register-form-container";

type Props = {
  policy: RegistrationPolicy;
  termsUrl?: string;
};

export function RegisterPage({ policy, termsUrl }: Props) {
  return (
    <LoginLayout termsUrl={termsUrl}>
      {policy.availableSlots === 0 ? (
        <p>定員に達したため、このサーバーには登録できません</p>
      ) : (
        <>
          <ol aria-label="手順" className="flex items-center gap-2 text-label">
            <li className="flex flex-1 items-center gap-1 text-muted">
              <CheckIcon className="size-4 text-brand" />
              ログイン
              <span className="ml-1 h-px flex-1 bg-line" />
            </li>
            <li
              aria-current="step"
              className="rounded-full bg-groove px-3 py-1 font-bold"
            >
              サーバー登録
            </li>
          </ol>
          <RegisterFormContainer
            requiresInviteCode={policy.mode === "inviteCode"}
          />
        </>
      )}
      <Form method="post" action="/logout" className="flex flex-col">
        <Button type="submit" variant="secondary">
          ログアウト
        </Button>
      </Form>
    </LoginLayout>
  );
}
