import { isValidHandle } from "@atproto/syntax";
import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useState } from "react";
import { useNavigation } from "react-router";
import { z } from "zodV4";

import { useHydrated } from "@/app/lib/use-hydrated";

import { LoginForm } from "./login-form";

const identifierSchema = z
  .string({
    message: "ハンドルを入力してください",
  })
  .refine(isValidHandle, {
    message: "有効なハンドルを入力してください",
  });

export const loginSchema = z.object({
  identifier: identifierSchema,
  inviteCode: z.string().optional(),
  readonly: z.boolean().optional(),
  register: z.boolean().optional(),
});

const inviteCodeRequiredSchema = z.object({
  identifier: identifierSchema,
  inviteCode: z.string({
    message: "招待コードを入力してください",
  }),
});

const atPassportHref = (options: { readonly: boolean; register: boolean }) => {
  const params = new URLSearchParams();
  if (options.readonly) params.set("readonly", "on");
  if (options.register) params.set("register", "on");
  return params.size > 0 ? `/login/atpassport?${params}` : "/login/atpassport";
};

export const LoginFormContainer = ({
  error,
  register = false,
  withInviteCode = false,
}: {
  error?: string;
  register?: boolean;
  withInviteCode?: boolean;
}) => {
  const schema = withInviteCode ? inviteCodeRequiredSchema : loginSchema;
  const navigation = useNavigation();
  const hydrated = useHydrated();
  const [readonly, setReadonly] = useState(false);
  const [form, fields] = useForm({
    id: "login-form",
    constraint: getZodConstraint(schema),
    shouldValidate: "onBlur",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema });
    },
  });

  return (
    <LoginForm
      formProps={getFormProps(form)}
      inputProps={getInputProps(fields.identifier, { type: "text" })}
      inviteCodeInputProps={
        withInviteCode
          ? getInputProps(fields.inviteCode, { type: "text" })
          : undefined
      }
      inviteCodeError={fields.inviteCode.errors?.[0]}
      readonlyInputProps={{
        name: "readonly",
        checked: readonly,
        disabled: !hydrated,
        onChange: (e) => setReadonly(e.target.checked),
      }}
      register={register}
      atPassportHref={atPassportHref({ readonly, register })}
      error={fields.identifier.errors?.[0] ?? error}
      loading={navigation.formAction === "/oauth/login"}
    />
  );
};
