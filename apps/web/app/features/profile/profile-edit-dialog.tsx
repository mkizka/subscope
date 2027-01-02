import { type RefObject, useState } from "react";
import { Form } from "react-router";
import { z } from "zodV4";

import { Button } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";

const imageFile = z
  .instanceof(File)
  .refine((file) => file.size <= 1_000_000)
  .optional();

export const profileSchema = z.object({
  displayName: z.string().trim().max(64).optional(),
  description: z
    .string()
    .overwrite((text) => text.replaceAll("\r\n", "\n"))
    .max(256)
    .optional(),
  avatar: imageFile,
  banner: imageFile,
});

type Props = {
  ref: RefObject<HTMLDialogElement | null>;
  displayName?: string;
  description?: string;
  loading?: boolean;
  error?: string;
  onSubmit: (formData: FormData) => void;
  onClose?: () => void;
};

export function ProfileEditDialog({
  ref,
  displayName,
  description,
  loading,
  error,
  onSubmit,
  onClose,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        data-write
        variant="secondary"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        プロフィールを編集
      </Button>
      <Dialog
        ref={ref}
        title="プロフィールを編集"
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={loading}
              onClick={() => ref.current?.close()}
            >
              キャンセル
            </Button>
            <Button type="submit" form="profile-edit-form" loading={loading}>
              保存する
            </Button>
          </>
        }
      >
        {open && (
          <Form
            id="profile-edit-form"
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit(new FormData(e.currentTarget));
            }}
          >
            {(["avatar", "banner"] as const).map((name) => (
              <label key={name} className="flex flex-col gap-1">
                <span className="text-label">
                  {name === "avatar" ? "アイコン" : "バナー"}
                </span>
                <input
                  type="file"
                  name={name}
                  accept="image/png,image/jpeg"
                  className="text-body"
                />
              </label>
            ))}
            {error && <p className="text-label text-danger">{error}</p>}
            <Input
              label="名前"
              name="displayName"
              maxLength={64}
              defaultValue={displayName}
            />
            <label className="flex flex-col gap-1">
              <span className="text-label">自己紹介</span>
              <textarea
                name="description"
                rows={4}
                maxLength={256}
                className="
                  resize-none rounded-xl border border-line px-3 py-2 text-input
                "
                defaultValue={description}
              />
            </label>
          </Form>
        )}
      </Dialog>
    </>
  );
}
