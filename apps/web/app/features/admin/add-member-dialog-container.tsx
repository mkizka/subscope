import { type AtIdentifierString, isAtIdentifierString } from "@atproto/syntax";
import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { z } from "zodV4";

import { fetchJson } from "@/app/lib/fetch-json";

import { AddMemberDialog } from "./add-member-dialog";

export const addMemberSchema = z.object({
  actor: z
    .string({ message: "ハンドルかDIDを入力してください" })
    .transform((value) => value.trim().replace(/^@/, ""))
    .pipe(
      z.custom<AtIdentifierString>(
        isAtIdentifierString,
        "ハンドルかDIDの形で入力してください",
      ),
    ),
});

const REQUEST_FAILED: SubmissionResult = {
  status: "error",
  error: { "": ["メンバーを追加できませんでした"] },
};

export function AddMemberDialogContainer() {
  const ref = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const { mutate, data, isPending, isError } = useMutation({
    mutationFn: (body: FormData) =>
      fetchJson<SubmissionResult>("/admin/api/server-members", {
        method: "PUT",
        body,
      }),
    onSuccess: (result) => {
      if (result.status !== "success") return;
      ref.current?.close();
      void queryClient.invalidateQueries({ queryKey: ["serverMembers"] });
    },
  });
  const [form, fields] = useForm({
    id: "add-member-form",
    lastResult: isError ? REQUEST_FAILED : data,
    constraint: getZodConstraint(addMemberSchema),
    shouldValidate: "onSubmit",
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: addMemberSchema });
    },
    onSubmit(event, { formData }) {
      event.preventDefault();
      mutate(formData);
    },
  });

  return (
    <AddMemberDialog
      ref={ref}
      formProps={getFormProps(form)}
      inputProps={getInputProps(fields.actor, { type: "text" })}
      error={(form.errors ?? fields.actor.errors)?.[0]}
      loading={isPending}
      onClose={() => form.reset()}
    />
  );
}
