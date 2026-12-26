import { AtPassportIcon } from "@atpassport/client";
import type { ComponentProps } from "react";
import { Form } from "react-router";

import { Button, buttonClass } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";

type Props = {
  formProps: ComponentProps<typeof Form>;
  inputProps: ComponentProps<"input">;
  inviteCodeInputProps?: ComponentProps<"input">;
  inviteCodeError?: string;
  readonlyInputProps: ComponentProps<"input">;
  atPassportHref: string;
  error?: string;
  loading: boolean;
};

export function LoginForm({
  formProps,
  inputProps,
  inviteCodeInputProps,
  inviteCodeError,
  readonlyInputProps,
  atPassportHref,
  error,
  loading,
}: Props) {
  return (
    <Form
      action="/oauth/login"
      method="POST"
      className="flex flex-col gap-4"
      {...formProps}
    >
      <Input
        label="ハンドル"
        placeholder="example.bsky.social"
        autoComplete="username"
        error={error}
        {...inputProps}
      />
      {inviteCodeInputProps && (
        <Input
          label="招待コード"
          placeholder="subsco-me-abcde"
          error={inviteCodeError}
          {...inviteCodeInputProps}
        />
      )}
      <label className="flex items-start gap-3 text-body">
        <input
          type="checkbox"
          className="mt-1 size-5 shrink-0 accent-brand"
          {...readonlyInputProps}
        />
        <span>
          閲覧のみでログイン
          <span className="block text-label text-muted">
            書き込みを禁止して安全に試せます。後から許可もできます
          </span>
        </span>
      </label>
      <Button type="submit" loading={loading}>
        {inviteCodeInputProps ? "新規登録" : "ログイン"}
      </Button>
      {!inviteCodeInputProps && (
        <a
          href={atPassportHref}
          className={buttonClass({ variant: "secondary" })}
        >
          <AtPassportIcon size={20} />
          @passportでログイン
        </a>
      )}
    </Form>
  );
}
