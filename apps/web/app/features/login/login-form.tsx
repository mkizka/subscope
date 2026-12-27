import { AtPassportIcon } from "@atpassport/client";
import type { ComponentProps } from "react";
import { Form } from "react-router";

import { Button, buttonClass } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";

type Props = {
  formProps: ComponentProps<typeof Form>;
  inputProps: ComponentProps<"input">;
  readonlyInputProps: ComponentProps<"input">;
  atPassportHref: string;
  error?: string;
  loading: boolean;
};

export function LoginForm({
  formProps,
  inputProps,
  readonlyInputProps,
  atPassportHref,
  error,
  loading,
}: Props) {
  const readonly = readonlyInputProps.checked;
  return (
    <Form
      action="/oauth/login"
      method="POST"
      className="flex flex-col gap-4"
      {...formProps}
    >
      <label className="flex items-start gap-3 text-body">
        <input
          type="checkbox"
          className="mt-1 size-5 shrink-0 accent-brand"
          {...readonlyInputProps}
        />
        <span>
          閲覧のみで使う
          <span className="block text-label text-muted">
            書き込みを禁止して安全に試せます。後から許可もできます
          </span>
        </span>
      </label>
      <Input
        label="Atmosphereアカウント"
        placeholder="example.bsky.social"
        autoComplete="username"
        error={error}
        {...inputProps}
      />
      <Button type="submit" loading={loading}>
        {readonly ? "ログイン（閲覧のみ）" : "ログイン"}
      </Button>
      <a
        href={atPassportHref}
        className={buttonClass({ variant: "secondary" })}
      >
        <AtPassportIcon size={20} />
        {readonly ? "@passportでログイン（閲覧のみ）" : "@passportでログイン"}
      </a>
    </Form>
  );
}
