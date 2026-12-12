import { useQuery } from "@tanstack/react-query";
import {
  CopyIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  LinkIcon,
  ListPlusIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import { Menu, menuItemClass } from "@/app/components/ui/menu";
import { AddToListDialog } from "@/app/features/list/add-to-list-dialog";
import { fetchJson } from "@/app/lib/fetch-json";
import type { loader } from "@/app/routes/api.list-membership.$did";

type MembershipResponse = Awaited<ReturnType<typeof loader>>["data"];

type Props = {
  did: string;
  handle: string;
};

export function ProfileMenuContainer({ did, handle }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const actor = handle === "handle.invalid" ? did : handle;
  const { data } = useQuery({
    queryKey: ["listMembership", did],
    queryFn: () => fetchJson<MembershipResponse>(`/api/list-membership/${did}`),
    enabled: open,
    throwOnError: true,
  });

  return (
    <>
      <Menu label="その他" trigger={<EllipsisIcon className="size-4" />}>
        <button
          type="button"
          className={menuItemClass}
          onClick={() =>
            void navigator.clipboard.writeText(`${location.origin}/${actor}`)
          }
        >
          <LinkIcon className="size-4" />
          リンクをコピー
        </button>
        <a
          href={`https://bsky.app/profile/${actor}`}
          target="_blank"
          rel="noreferrer"
          className={menuItemClass}
        >
          <ExternalLinkIcon className="size-4" />
          Blueskyで見る
        </a>
        <button
          type="button"
          className={menuItemClass}
          onClick={() =>
            void navigator.clipboard.writeText(
              `https://bsky.app/profile/${actor}`,
            )
          }
        >
          <CopyIcon className="size-4" />
          Blueskyのリンクをコピー
        </button>
        <button
          type="button"
          className={menuItemClass}
          onClick={() => {
            setOpen(true);
            ref.current?.showModal();
          }}
        >
          <ListPlusIcon className="size-4" />
          リストに追加
        </button>
      </Menu>
      <AddToListDialog
        ref={ref}
        did={did}
        lists={data?.lists}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
