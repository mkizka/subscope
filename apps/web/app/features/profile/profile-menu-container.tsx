import { useInfiniteQuery } from "@tanstack/react-query";
import {
  CopyIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  LinkIcon,
  ListPlusIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import { LoadMore } from "@/app/components/load-more";
import { Menu, menuItemClass } from "@/app/components/ui/menu";
import { AddToListDialog } from "@/app/features/list/add-to-list-dialog";
import { fetchJson, isLoadError } from "@/app/lib/fetch-json";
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
  const query = useInfiniteQuery({
    queryKey: ["listMembership", did],
    queryFn: ({ pageParam }) =>
      fetchJson<MembershipResponse>(
        `/api/list-membership/${did}?${new URLSearchParams(pageParam && { cursor: pageParam })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    enabled: open,
    throwOnError: isLoadError,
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
        lists={query.data?.pages.flatMap((page) => page.lists)}
        onClose={() => setOpen(false)}
      >
        <LoadMore query={query} />
      </AddToListDialog>
    </>
  );
}
