import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useActionData, useNavigation } from "react-router";
import { z } from "zodV4";

import { RegisterForm } from "./register-form";

export const registerSchema = z.object({
  inviteCode: z.string({
    message: "招待コードを入力してください",
  }),
});

export function RegisterFormContainer() {
  const lastResult = useActionData<SubmissionResult>();
  const navigation = useNavigation();
  const [form, fields] = useForm({
    id: "register-form",
    lastResult,
    constraint: getZodConstraint(registerSchema),
    shouldValidate: "onBlur",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: registerSchema });
    },
  });

  return (
    <RegisterForm
      formProps={getFormProps(form)}
      inviteCodeInputProps={getInputProps(fields.inviteCode, { type: "text" })}
      error={(form.errors ?? fields.inviteCode.errors)?.[0]}
      loading={navigation.formAction === "/login"}
    />
  );
}
