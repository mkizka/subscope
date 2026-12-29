import { CheckIcon, ChevronRightIcon, ShieldCheckIcon } from "lucide-react";
import { ViewTransition } from "react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Periscope } from "@/app/components/ui/periscope";
import type { RegistrationPolicy } from "@/app/features/admin/registration-policy-form";
import { LoginFormContainer } from "@/app/features/login/login-form-container";
import { RegisterFormContainer } from "@/app/features/login/register-form-container";
import { RegistrationNotice } from "@/app/features/login/registration-notice";
import { AboutDialog } from "@/app/features/server/about-dialog";

type Props = {
  step: "setup" | "login" | "inviteCode" | "full";
  loginError?: string;
  policy?: RegistrationPolicy;
  termsUrl?: string;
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
  loginError,
  policy = { mode: "inviteCode" },
  termsUrl,
}: Props) {
  return (
    <ViewTransition default="none" enter="page-enter" exit="page-exit">
      <main className="flex min-h-dvh items-center justify-center bg-frame p-4">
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
              <div
                className="
                  -mx-6 -mt-6 flex flex-col gap-1 rounded-t-3xl bg-brand px-6
                  py-4 text-on-brand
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
            {step === "login" && <RegistrationNotice policy={policy} />}
            {(step === "setup" || step === "login") && (
              <LoginFormContainer
                allowReadonly={step === "login"}
                error={loginError}
              />
            )}
            {step === "inviteCode" && (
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
                    サーバー登録
                  </li>
                </ol>
                <RegisterFormContainer />
              </>
            )}
            {step === "full" && (
              <p>定員に達したため、このサーバーには登録できません</p>
            )}
            {(step === "inviteCode" || step === "full") && <LogoutForm />}
            {termsUrl && (
              <a
                href={termsUrl}
                target="_blank"
                rel="noreferrer"
                className="
                  self-center text-label text-brand
                  hover:underline
                "
              >
                利用規約・プライバシーポリシー
              </a>
            )}
          </div>
        </div>
      </main>
    </ViewTransition>
  );
}
