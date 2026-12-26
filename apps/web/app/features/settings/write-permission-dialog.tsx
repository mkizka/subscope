import type { RefObject } from "react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/dialog";

type Props = {
  ref?: RefObject<HTMLDialogElement | null>;
  open?: boolean;
  returnTo: string;
  loading: boolean;
};

export function WritePermissionDialog({ ref, open, returnTo, loading }: Props) {
  return (
    <Dialog
      ref={ref}
      open={open}
      title="書き込みの許可が必要です"
      actions={
        <Form method="post" action="/oauth/grant" className="flex gap-2">
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button
            type="button"
            variant="secondary"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          >
            キャンセル
          </Button>
          <Button type="submit" loading={loading}>
            許可する
          </Button>
        </Form>
      }
    >
      <p>
        今は閲覧のみでログインしています。許可すると、投稿やいいねができるようになります。
      </p>
    </Dialog>
  );
}
