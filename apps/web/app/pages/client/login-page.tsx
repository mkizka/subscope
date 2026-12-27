import { CheckIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Periscope } from "@/app/components/ui/periscope";
import { Tabs } from "@/app/components/ui/tabs";
import type { RegistrationPolicy } from "@/app/features/admin/registration-policy-form";
import { LoginFormContainer } from "@/app/features/login/login-form-container";
import { RegisterFormContainer } from "@/app/features/login/register-form-container";
import { AboutDialog } from "@/app/features/server/about-dialog";

type Props = {
  step: "setup" | "login" | "inviteCode" | "confirm" | "full";
  handle?: string | null;
  defaultTab?: "login" | "register";
  loginError?: string;
  inviteCodeError?: string;
  policy?: RegistrationPolicy;
};

const registrationNotice = (policy: RegistrationPolicy) => {
  switch (policy.mode) {
    case "inviteCode":
      return "招待コードで新規登録してください";
    case "open":
      return "誰でも新規登録できます";
    case "memberLimit":
      return null;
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
  defaultTab = "register",
  loginError,
  inviteCodeError,
  policy = { mode: "inviteCode" },
}: Props) {
  const [tab, setTab] = useState(defaultTab);
  const isFull = policy.availableSlots === 0;
  const isRegisterTab = step === "login" && tab === "register";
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
          {notice && <p className="text-label">{notice}</p>}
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
          {step === "login" && (
            <Tabs
              tabs={[
                {
                  label: "新規登録",
                  selected: tab === "register",
                  onClick: () => setTab("register"),
                },
                {
                  label: "ログイン",
                  selected: tab === "login",
                  onClick: () => setTab("login"),
                },
              ]}
            />
          )}
          {isRegisterTab && !isFull && (
            <div className="flex flex-col gap-1">
              <h2 className="text-heading">お持ちのアカウントで登録</h2>
              <p className="text-label text-muted">
                BlueskyまたはAtmosphereアカウントをそのまま使います。新しいアカウントは作りません
              </p>
            </div>
          )}
          {step === "login" &&
            tab === "login" &&
            policy.mode === "inviteCode" && (
              <p className="text-label text-muted">
                このサーバーに登録していないアカウントは、ログイン後に招待コードの入力が必要です
              </p>
            )}
          {step === "setup" && (
            <p>最初にログインしたアカウントがこのサーバーの管理者になります</p>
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
                  招待コード
                </li>
              </ol>
              <p>このサーバーを使うには招待コードを入力してください</p>
            </>
          )}
          {step === "confirm" && (
            <>
              <h2 className="text-heading">このサーバーに登録しますか？</h2>
              <p className="wrap-anywhere">
                {handle ? `@${handle} ` : "ログイン中のアカウント"}
                はまだ登録されていません
              </p>
            </>
          )}
          {step === "full" && (
            <p>定員に達したため、このサーバーには登録できません</p>
          )}
          {(step === "inviteCode" || step === "confirm") && (
            <RegisterFormContainer
              error={inviteCodeError}
              withInviteCode={step === "inviteCode"}
            />
          )}
          {(step === "inviteCode" || step === "confirm" || step === "full") && (
            <LogoutForm />
          )}
          {isRegisterTab && policy.mode === "memberLimit" && (
            <p
              className={
                isFull ? "rounded-xl bg-surface-2 p-3 text-label" : "text-label"
              }
            >
              {isFull
                ? `定員（${policy.maxMembers}人）に達したため、新規登録を受け付けていません`
                : `あと${policy.availableSlots}人登録できます（定員${policy.maxMembers}人）`}
            </p>
          )}
          {(step === "setup" || step === "login") &&
            !(isRegisterTab && isFull) && (
              <LoginFormContainer
                error={loginError}
                register={isRegisterTab}
                withInviteCode={isRegisterTab && policy.mode === "inviteCode"}
              />
            )}
        </div>
      </div>
    </main>
  );
}
