import { AtPassportIcon } from "@atpassport/client/ui";
import type { ComponentProps } from "react";
import { Form } from "react-router";

import { Button, buttonClass } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";

import { BlueskyIcon } from "./bluesky-icon";

type Props = {
  formProps: ComponentProps<typeof Form>;
  inputProps: ComponentProps<"input">;
  readonlyInputProps?: ComponentProps<"input">;
  blueskyHref: string;
  atPassportHref: string;
  error?: string;
  loading: boolean;
};

export function LoginForm({
  formProps,
  inputProps,
  readonlyInputProps,
  blueskyHref,
  atPassportHref,
  error,
  loading,
}: Props) {
  const readonly = readonlyInputProps?.checked;
  return (
    <Form
      action="/login/handle"
      method="POST"
      className="flex flex-col gap-4"
      {...formProps}
    >
      {readonlyInputProps && (
        <label className="flex items-start gap-3 text-body">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-brand"
            {...readonlyInputProps}
          />
          <span>
            閲覧のみで使う
            <span className="block text-label text-muted">
              書き込みを禁止して安全に試せます。権限は後から許可することもできます
            </span>
          </span>
        </label>
      )}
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
      <p
        className="
          flex items-center gap-3 text-label text-muted
          before:h-px before:flex-1 before:bg-line
          after:h-px after:flex-1 after:bg-line
        "
      >
        {readonly ? "または以下でログイン（閲覧のみ）" : "または以下でログイン"}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <a href={blueskyHref} className={buttonClass({ variant: "secondary" })}>
          <BlueskyIcon />
          Bluesky
        </a>
        <a
          href={atPassportHref}
          className={buttonClass({ variant: "secondary" })}
        >
          <AtPassportIcon size={20} />
          @passport
        </a>
      </div>
    </Form>
  );
}
