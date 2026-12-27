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
  return (
    <Form
      action="/oauth/login"
      method="POST"
      className="flex flex-col gap-4"
      {...formProps}
    >
      <Input
        label="Atmosphereアカウント"
        placeholder="example.bsky.social"
        autoComplete="username"
        error={error}
        {...inputProps}
      />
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
        ログイン
      </Button>
      <a
        href={atPassportHref}
        className={buttonClass({ variant: "secondary" })}
      >
        <AtPassportIcon size={20} />
        @passportでログイン
      </a>
    </Form>
  );
}
