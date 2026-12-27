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
  register?: boolean;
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
  register = false,
  atPassportHref,
  error,
  loading,
}: Props) {
  const submitLabel = register ? "新規登録" : "ログイン";
  return (
    <Form
      action="/oauth/login"
      method="POST"
      className="flex flex-col gap-4"
      {...formProps}
    >
      {register && <input type="hidden" name="register" value="on" />}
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
          {register ? "閲覧のみで登録" : "閲覧のみでログイン"}
          {register && (
            <span className="block text-label text-muted">
              書き込みを禁止して安全に試せます。後から許可もできます
            </span>
          )}
        </span>
      </label>
      <Button type="submit" loading={loading}>
        {submitLabel}
      </Button>
      {!inviteCodeInputProps && (
        <a
          href={atPassportHref}
          className={buttonClass({ variant: "secondary" })}
        >
          <AtPassportIcon size={20} />
          @passportで{submitLabel}
        </a>
      )}
    </Form>
  );
}
