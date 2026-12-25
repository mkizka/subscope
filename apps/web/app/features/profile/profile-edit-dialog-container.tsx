import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useFetcher } from "react-router";

import { compressImage } from "@/app/lib/compress-image";
import type { action } from "@/app/routes/api.my-profile";

import { ProfileEditDialog } from "./profile-edit-dialog";

type Props = {
  displayName?: string;
  description?: string;
};

export function ProfileEditDialogContainer(props: Props) {
  const queryClient = useQueryClient();
  const fetcher = useFetcher<typeof action>();
  const submitter = useMutation({
    mutationFn: async (formData: FormData) => {
      for (const name of ["avatar", "banner"]) {
        const file = formData.get(name);
        if (file instanceof File && file.size > 0) {
          formData.set(name, await compressImage(file, 1_000_000));
        }
      }
      await fetcher.submit(formData, {
        method: "post",
        action: "/api/my-profile",
        encType: "multipart/form-data",
      });
    },
  });
  const saved = fetcher.state === "idle" && !!fetcher.data;

  useEffect(() => {
    if (saved) void queryClient.invalidateQueries({ queryKey: ["profile"] });
  }, [saved, queryClient]);

  return (
    <ProfileEditDialog
      {...props}
      loading={submitter.isPending || fetcher.state !== "idle"}
      error={submitter.isError ? "読み込めない画像があります" : undefined}
      onSubmit={(formData) => submitter.mutate(formData)}
      onClose={() => submitter.reset()}
    />
  );
}
