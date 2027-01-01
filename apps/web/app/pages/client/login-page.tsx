import { ShieldCheckIcon } from "lucide-react";

import type { RegistrationPolicy } from "@/app/features/admin/registration-policy-form";
import { LoginFormContainer } from "@/app/features/login/login-form-container";
import { LoginLayout } from "@/app/features/login/login-layout";
import { RegistrationNotice } from "@/app/features/login/registration-notice";

type Props = {
  initialized: boolean;
  loginError?: string;
  policy: RegistrationPolicy;
  termsUrl?: string;
};

export function LoginPage({
  initialized,
  loginError,
  policy,
  termsUrl,
}: Props) {
  return (
    <LoginLayout termsUrl={termsUrl}>
      {initialized ? (
        <RegistrationNotice policy={policy} />
      ) : (
        <div
          className="
            -mx-6 -mt-6 flex flex-col gap-1 rounded-t-3xl bg-brand px-6 py-4
            text-on-brand
          "
        >
          <h3 className="flex items-center gap-2 text-heading">
            <ShieldCheckIcon className="size-6" />
            管理者の登録
          </h3>
          <p className="text-label">
            最初にログインしたアカウントがこのサーバーの管理者になります
          </p>
        </div>
      )}
      <LoginFormContainer allowReadonly={initialized} error={loginError} />
    </LoginLayout>
  );
}
