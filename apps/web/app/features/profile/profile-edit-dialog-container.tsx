import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useFetcher } from "react-router";

import type { action } from "@/app/routes/api.my-profile";

import { ProfileEditDialog } from "./profile-edit-dialog";

type Props = {
  displayName?: string;
  description?: string;
};

export function ProfileEditDialogContainer(props: Props) {
  const queryClient = useQueryClient();
  const fetcher = useFetcher<typeof action>();
  const saved = fetcher.state === "idle" && !!fetcher.data;

  useEffect(() => {
    if (saved) void queryClient.invalidateQueries({ queryKey: ["profile"] });
  }, [saved, queryClient]);

  return (
    <ProfileEditDialog
      {...props}
      loading={fetcher.state !== "idle"}
      onSubmit={(formData) =>
        void fetcher.submit(formData, {
          method: "post",
          action: "/api/my-profile",
          encType: "multipart/form-data",
        })
      }
    />
  );
}
