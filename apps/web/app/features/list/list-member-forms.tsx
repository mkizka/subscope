import { isAtIdentifierString, isAtUriString } from "@atproto/syntax";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Form } from "react-router";
import { z } from "zodV4";

import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { fetchJson } from "@/app/lib/fetch-json";

export const addListMemberSchema = z.object({
  listUri: z.string().refine(isAtUriString),
  handle: z.string().trim().refine(isAtIdentifierString),
});

export const removeListMemberSchema = z.object({
  listItemUri: z.string().refine(isAtUriString),
});

function useListMemberMutation(method: "POST" | "DELETE") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: FormData | URLSearchParams) =>
      fetchJson<null>("/api/list-members", { method, body }),
    onSuccess: () => void queryClient.invalidateQueries(),
  });
}

export function AddListMemberForm({ listUri }: { listUri: string }) {
  const { mutate, isPending, isError } = useListMemberMutation("POST");
  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        mutate(new FormData(e.currentTarget));
      }}
      className="
        flex gap-2 border-b border-line p-4
        lg:px-6
      "
    >
      <input type="hidden" name="listUri" value={listUri} />
      <div className="flex-1">
        <Input
          name="handle"
          aria-label="ハンドル"
          placeholder="alice.bsky.social"
          required
          error={isError ? "メンバーを追加できませんでした" : undefined}
        />
      </div>
      <Button type="submit" data-write loading={isPending}>
        追加する
      </Button>
    </Form>
  );
}

export function RemoveListMemberButton({
  listItemUri,
}: {
  listItemUri: string;
}) {
  const { mutate, isPending } = useListMemberMutation("DELETE");
  return (
    <Button
      type="button"
      data-write
      variant="secondary"
      size="sm"
      loading={isPending}
      onClick={() => mutate(new URLSearchParams({ listItemUri }))}
    >
      削除
    </Button>
  );
}

export function AddListMemberButton({
  listUri,
  did,
}: {
  listUri: string;
  did: string;
}) {
  const { mutate, isPending } = useListMemberMutation("POST");
  return (
    <Button
      type="button"
      data-write
      variant="secondary"
      size="sm"
      loading={isPending}
      onClick={() => mutate(new URLSearchParams({ listUri, handle: did }))}
    >
      追加
    </Button>
  );
}
