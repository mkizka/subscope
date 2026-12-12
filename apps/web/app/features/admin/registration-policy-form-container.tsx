import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useActionData, useNavigation } from "react-router";
import { z } from "zodV4";

import {
  type RegistrationMode,
  RegistrationPolicyForm,
} from "./registration-policy-form";

export const registrationPolicySchema = z
  .object({
    mode: z.enum(["inviteCode", "memberLimit", "open"]),
    maxMembers: z
      .number({ message: "1以上の数を入力してください" })
      .int({ message: "1以上の数を入力してください" })
      .min(1, { message: "1以上の数を入力してください" })
      .optional(),
  })
  .refine((v) => v.mode !== "memberLimit" || v.maxMembers !== undefined, {
    path: ["maxMembers"],
    message: "最大人数を入力してください",
  });

type Props = {
  policy: {
    mode: RegistrationMode;
    maxMembers?: number;
    availableSlots?: number;
  };
};

export function RegistrationPolicyFormContainer({ policy }: Props) {
  const lastResult = useActionData<SubmissionResult>();
  const navigation = useNavigation();
  const [form, fields] = useForm({
    id: "registration-policy-form",
    lastResult,
    defaultValue: { mode: policy.mode, maxMembers: policy.maxMembers },
    constraint: getZodConstraint(registrationPolicySchema),
    shouldValidate: "onSubmit",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: registrationPolicySchema });
    },
  });

  return (
    <RegistrationPolicyForm
      formProps={getFormProps(form)}
      mode={fields.mode.value}
      modeName={fields.mode.name}
      maxMembersInputProps={getInputProps(fields.maxMembers, {
        type: "number",
      })}
      maxMembersError={fields.maxMembers.errors?.[0]}
      availableSlots={policy.availableSlots}
      saved={lastResult?.status === "success" && navigation.state === "idle"}
      loading={navigation.state === "submitting"}
    />
  );
}
