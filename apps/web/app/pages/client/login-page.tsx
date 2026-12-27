import { CheckIcon, ChevronRightIcon } from "lucide-react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Periscope } from "@/app/components/ui/periscope";
import type { RegistrationPolicy } from "@/app/features/admin/registration-policy-form";
import { LoginFormContainer } from "@/app/features/login/login-form-container";
import { RegisterFormContainer } from "@/app/features/login/register-form-container";
import { AboutDialog } from "@/app/features/server/about-dialog";

type Props = {
  step: "setup" | "login" | "inviteCode" | "confirm" | "full";
  handle?: string | null;
  loginError?: string;
  policy?: RegistrationPolicy;
};

const registrationNotice = (policy: RegistrationPolicy) => {
  switch (policy.mode) {
    case "inviteCode":
      return "このサーバーに登録していない方は、ログイン後に招待コードの入力が必要です";
    case "open":
      return null;
    case "memberLimit":
      return policy.availableSlots === 0
        ? `定員（${policy.maxMembers}人）に達したため、新規登録を受け付けていません`
        : `あと${policy.availableSlots}人登録できます（定員${policy.maxMembers}人）`;
  }
};

function LogoutForm() {
  return (
    <Form method="post" action="/oauth/logout" className="flex flex-col">
      <Button type="submit" variant="secondary">
        ログアウト
      </Button>
    </Form>
  );
}

export function LoginPage({
  step,
  handle,
  loginError,
  policy = { mode: "inviteCode" },
}: Props) {
  const notice = registrationNotice(policy);
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div
        className="
          flex w-full max-w-sm flex-col gap-6
          lg:max-w-none lg:flex-row lg:justify-center lg:gap-12
        "
      >
        <section
          className="
            flex flex-col items-center justify-center gap-4 text-center
            text-on-frame
            lg:w-sm lg:items-start lg:text-left
          "
        >
          <div className="flex items-center gap-2">
            <Periscope className="size-8 text-on-frame-muted" />
            <h1 className="text-title">Subscope</h1>
          </div>
          <h2 className="text-heading">
            Blueskyとつながる
            <br />
            省ストレージな分散SNS実装
          </h2>
          <AboutDialog>
            {(open) => (
              <button
                type="button"
                className="
                  flex items-center gap-1 text-label text-sky
                  hover:underline
                "
                onClick={open}
              >
                くわしく
                <ChevronRightIcon className="size-4" />
              </button>
            )}
          </AboutDialog>
        </section>
        <div
          className="
            flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-surface p-6
          "
        >
          {step === "setup" && (
            <p>最初にログインしたアカウントがこのサーバーの管理者になります</p>
          )}
          {step === "login" && notice && (
            <p className="rounded-xl bg-surface-2 p-3 text-label">{notice}</p>
          )}
          {(step === "setup" || step === "login") && (
            <LoginFormContainer error={loginError} />
          )}
          {(step === "inviteCode" || step === "confirm") && (
            <>
              <ol
                aria-label="手順"
                className="flex items-center gap-2 text-label"
              >
                <li className="flex flex-1 items-center gap-1 text-muted">
                  <CheckIcon className="size-4 text-brand" />
                  ログイン
                  <span className="ml-1 h-px flex-1 bg-line" />
                </li>
                <li
                  aria-current="step"
                  className="rounded-full bg-groove px-3 py-1 font-bold"
                >
                  登録
                </li>
              </ol>
              <h2 className="text-heading wrap-anywhere">
                {handle ? `@${handle} ` : "ログイン中のアカウント"}
                をこのサーバーに登録します
              </h2>
              <ul className="list-disc space-y-1 pl-5 text-label">
                <li>
                  投稿・いいね・フォローなどの公開データを、過去の分も含めてこのサーバーに保存します
                </li>
                <li>
                  投稿とリポストが、このサーバーのローカルタイムラインに表示されます
                </li>
                <li>
                  登録は設定からいつでも解除できます。保存したデータは解除しても残ります
                </li>
              </ul>
              <RegisterFormContainer withInviteCode={step === "inviteCode"} />
            </>
          )}
          {step === "full" && (
            <p>定員に達したため、このサーバーには登録できません</p>
          )}
          {(step === "inviteCode" || step === "confirm" || step === "full") && (
            <LogoutForm />
          )}
        </div>
      </div>
    </main>
  );
}
