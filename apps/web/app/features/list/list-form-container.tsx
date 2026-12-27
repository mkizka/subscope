import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { z } from "zodV4";

import { fetchJson } from "@/app/lib/fetch-json";

import { isNameTooLong, ListForm } from "./list-form";

export const listSchema = z.object({
  rkey: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1)
    .refine((name) => !isNameTooLong(name)),
  description: z.string().max(300).optional(),
});

type Props = Pick<
  ComponentProps<typeof ListForm>,
  "ref" | "title" | "submitLabel" | "name" | "description"
> & {
  rkey?: string;
};

export function ListFormContainer({ rkey, ref, ...props }: Props) {
  const queryClient = useQueryClient();
  const { mutate, reset, isPending, isError } = useMutation({
    mutationFn: (body: FormData) =>
      fetchJson<null>("/api/my-lists", { method: "POST", body }),
    onSuccess: () => {
      ref.current?.close();
      void queryClient.invalidateQueries();
    },
  });

  return (
    <ListForm
      {...props}
      ref={ref}
      loading={isPending}
      error={isError ? "リストを保存できませんでした" : undefined}
      onSubmit={(formData) => {
        if (rkey) formData.set("rkey", rkey);
        mutate(formData);
      }}
      onClose={reset}
    />
  );
}
