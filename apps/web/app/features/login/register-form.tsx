import type { ComponentProps } from "react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";

type Props = {
  formProps: ComponentProps<typeof Form>;
  inviteCodeInputProps?: ComponentProps<"input">;
  error?: string;
  loading: boolean;
};

export function RegisterForm({
  formProps,
  inviteCodeInputProps,
  error,
  loading,
}: Props) {
  return (
    <Form method="post" className="flex flex-col gap-4" {...formProps}>
      {inviteCodeInputProps ? (
        <Input
          label="招待コード"
          placeholder="subsco-me-abcde"
          error={error}
          {...inviteCodeInputProps}
        />
      ) : (
        error && (
          <p role="alert" className="text-label text-danger">
            {error}
          </p>
        )
      )}
      <Button type="submit" loading={loading}>
        登録する
      </Button>
    </Form>
  );
}
