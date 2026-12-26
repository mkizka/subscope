import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";

type Props = {
  canWrite: boolean;
  returnTo: string;
  loading: boolean;
};

export function WritePermission({ canWrite, returnTo, loading }: Props) {
  return (
    <Form
      method="post"
      action="/oauth/grant"
      className="flex items-center justify-between gap-3 px-3"
    >
      <span className="text-body">書き込み権限</span>
      <input type="hidden" name="returnTo" value={returnTo} />
      <Button type="submit" size="sm" disabled={canWrite} loading={loading}>
        {canWrite ? "許可済み" : "許可する"}
      </Button>
    </Form>
  );
}
