import { isValidHandle } from "@atproto/syntax";
import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useState } from "react";
import { useNavigation } from "react-router";
import { z } from "zodV4";

import { useHydrated } from "@/app/lib/use-hydrated";

import { LoginForm } from "./login-form";

export const loginSchema = z.object({
  identifier: z
    .string({
      message: "ハンドルを入力してください",
    })
    .refine(isValidHandle, {
      message: "有効なハンドルを入力してください",
    }),
  readonly: z.boolean().optional(),
});

export const LoginFormContainer = ({ error }: { error?: string }) => {
  const navigation = useNavigation();
  const hydrated = useHydrated();
  const [readonly, setReadonly] = useState(false);
  const search = readonly ? "?readonly=on" : "";
  const [form, fields] = useForm({
    id: "login-form",
    constraint: getZodConstraint(loginSchema),
    shouldValidate: "onBlur",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: loginSchema });
    },
  });

  return (
    <LoginForm
      formProps={getFormProps(form)}
      inputProps={getInputProps(fields.identifier, { type: "text" })}
      readonlyInputProps={{
        name: "readonly",
        checked: readonly,
        disabled: !hydrated,
        onChange: (e) => setReadonly(e.target.checked),
      }}
      blueskyHref={`/login/bluesky${search}`}
      atPassportHref={`/login/atpassport${search}`}
      error={fields.identifier.errors?.[0] ?? error}
      loading={navigation.formAction === "/oauth/login"}
    />
  );
};
