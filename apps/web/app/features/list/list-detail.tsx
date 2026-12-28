import { AtUri } from "@atproto/syntax";
import { EllipsisIcon, PencilIcon, TrashIcon } from "lucide-react";
import { type ReactNode, useRef } from "react";

import { ConfirmDialog } from "@/app/components/confirm-dialog";
import { BackLink, PageHeader } from "@/app/components/page-header";
import { Menu, menuItemClass } from "@/app/components/ui/menu";
import { StickyTabs } from "@/app/components/ui/tabs";

import { ListFormContainer } from "./list-form-container";

type Props = {
  handle: string;
  uri: string;
  name: string;
  description?: string;
  tab: "posts" | "members";
  onTabChange: (tab: "posts" | "members") => void;
  isSelf: boolean;
  deleting?: boolean;
  onDelete: () => void;
  children: ReactNode;
};

export function ListDetail({
  handle,
  uri,
  name,
  description,
  tab,
  onTabChange,
  isSelf,
  deleting,
  onDelete,
  children,
}: Props) {
  const editRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <PageHeader>
        <BackLink to={`/${handle}`} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate text-title">{name}</h1>
          <p className="truncate text-caption">@{handle} が作成</p>
        </div>
        {isSelf && (
          <ConfirmDialog
            title={`「${name}」を削除しますか？`}
            description="リストとそのメンバー登録が削除され、元に戻せません。"
            confirmLabel="削除する"
            danger
            onConfirm={onDelete}
          >
            {(openDelete) => (
              <Menu
                label="操作"
                loading={deleting}
                trigger={<EllipsisIcon className="size-4" />}
              >
                <button
                  type="button"
                  data-write
                  className={menuItemClass}
                  onClick={() => editRef.current?.showModal()}
                >
                  <PencilIcon className="size-4" />
                  編集する
                </button>
                <button
                  type="button"
                  data-write
                  className={`
                    ${menuItemClass}
                    text-danger
                  `}
                  onClick={openDelete}
                >
                  <TrashIcon className="size-4" />
                  削除する
                </button>
              </Menu>
            )}
          </ConfirmDialog>
        )}
      </PageHeader>
      {description && (
        <p
          className="
            border-b border-line p-4 wrap-break-word whitespace-pre-wrap
            lg:px-6
          "
        >
          {description}
        </p>
      )}
      {isSelf && (
        <ListFormContainer
          rkey={new AtUri(uri).rkey}
          ref={editRef}
          title="リストを編集"
          submitLabel="保存する"
          name={name}
          description={description}
        />
      )}
      <StickyTabs
        tabs={[
          {
            label: "投稿",
            selected: tab === "posts",
            onClick: () => onTabChange("posts"),
          },
          {
            label: "メンバー",
            selected: tab === "members",
            onClick: () => onTabChange("members"),
          },
        ]}
      />
      {children}
    </>
  );
}
