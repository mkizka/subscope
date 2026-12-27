import { type RefObject, useId, useState } from "react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";

const MAX_NAME_BYTES = 64;

export const isNameTooLong = (name: string) =>
  new TextEncoder().encode(name).length > MAX_NAME_BYTES;

type Props = {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  submitLabel: string;
  name?: string;
  description?: string;
  loading?: boolean;
  error?: string;
  onSubmit: (formData: FormData) => void;
  onClose?: () => void;
};

export function ListForm({
  ref,
  title,
  submitLabel,
  name,
  description,
  loading,
  error,
  onSubmit,
  onClose,
}: Props) {
  const formId = useId();
  const [nameTooLong, setNameTooLong] = useState(false);

  return (
    <Dialog
      ref={ref}
      title={title}
      onClose={onClose}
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
          <Button
            type="submit"
            form={formId}
            loading={loading}
            disabled={nameTooLong}
          >
            {submitLabel}
          </Button>
        </>
      }
    >
      <Form
        id={formId}
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(new FormData(e.currentTarget));
        }}
      >
        {error && (
          <p role="alert" className="text-label text-danger">
            {error}
          </p>
        )}
        <Input
          label="名前"
          name="name"
          required
          defaultValue={name}
          error={nameTooLong ? "名前が長すぎます" : undefined}
          onChange={(e) => setNameTooLong(isNameTooLong(e.target.value.trim()))}
        />
        <Input
          label="説明"
          name="description"
          maxLength={300}
          defaultValue={description}
        />
      </Form>
    </Dialog>
  );
}
