import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { compressImage } from "@/app/lib/compress-image";
import { fetchJson } from "@/app/lib/fetch-json";

import { ProfileEditDialog } from "./profile-edit-dialog";

type Props = {
  displayName?: string;
  description?: string;
};

export function ProfileEditDialogContainer(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const submitter = useMutation({
    mutationFn: async (formData: FormData) => {
      for (const name of ["avatar", "banner"]) {
        const file = formData.get(name);
        if (file instanceof File && file.size > 0) {
          formData.set(name, await compressImage(file, 1_000_000));
        }
      }
      await fetchJson("/api/my-profile", { method: "POST", body: formData });
    },
    onSuccess: () => {
      ref.current?.close();
      void queryClient.invalidateQueries();
    },
  });

  return (
    <ProfileEditDialog
      {...props}
      ref={ref}
      loading={submitter.isPending}
      error={
        submitter.error instanceof DOMException
          ? "読み込めない画像があります"
          : submitter.error
            ? "プロフィールを保存できませんでした"
            : undefined
      }
      onSubmit={(formData) => submitter.mutate(formData)}
      onClose={() => submitter.reset()}
    />
  );
}
