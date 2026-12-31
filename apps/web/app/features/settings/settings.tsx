import { ExternalLinkIcon, LogOutIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Form } from "react-router";

import { ConfirmDialog } from "@/app/components/confirm-dialog";
import { PageHeader } from "@/app/components/page-header";
import { Avatar } from "@/app/components/ui/avatar";
import { Button } from "@/app/components/ui/button";
import { DrawerContainer } from "@/app/features/navigation/drawer-container";

type Props = {
  avatarUrl?: string;
  displayName?: string;
  handle?: string;
  accountUrl?: string | null;
  serverDid?: string;
  isAdmin: boolean;
  writePermission: ReactNode;
  pushSetting: ReactNode;
  onLogout: () => void;
  onLeave: () => void;
};

export function Settings({
  avatarUrl,
  displayName,
  handle,
  accountUrl,
  serverDid,
  isAdmin,
  writePermission,
  pushSetting,
  onLogout,
  onLeave,
}: Props) {
  return (
    <>
      <PageHeader>
        <DrawerContainer />
        <h1 className="text-title">設定</h1>
      </PageHeader>
      <section
        className="
          p-4
          lg:px-6
        "
      >
        <div className="flex items-center gap-3 px-3">
          <Avatar src={avatarUrl} />
          <div className="min-w-0">
            <div className="truncate text-body font-bold">{displayName}</div>
            <div className="truncate text-label text-muted">@{handle}</div>
          </div>
        </div>
      </section>
      <section
        className="
          space-y-4 p-4
          lg:px-6
        "
      >
        <h2 className="text-label font-bold">アカウント</h2>
        {accountUrl && (
          <a
            href={accountUrl}
            target="_blank"
            rel="noreferrer"
            className="
              flex items-center justify-between rounded-xl px-3 py-2
              hover:bg-surface-2
            "
          >
            <div className="min-w-0">
              <div className="text-body">アカウント設定</div>
              <div className="truncate text-caption text-muted">
                {new URL(accountUrl).host} で設定できます
              </div>
            </div>
            <ExternalLinkIcon
              className="size-4 shrink-0"
              aria-hidden
              data-testid="external-link-icon"
            />
          </a>
        )}
        {writePermission}
      </section>
      {pushSetting}
      <section
        className="
          space-y-4 p-4
          lg:px-6
        "
      >
        <h2 className="text-label font-bold">サーバー</h2>
        <div className="flex items-center justify-between gap-3 px-3">
          <div className="min-w-0">
            <div className="text-body wrap-anywhere">{serverDid} に登録中</div>
            {isAdmin && (
              <div className="text-caption text-muted">
                管理者は登録を解除できません
              </div>
            )}
          </div>
          <ConfirmDialog
            title="サーバー登録を解除しますか？"
            description="登録解除後はログアウトします。"
            confirmLabel="サーバー登録を解除"
            danger
            onConfirm={onLeave}
          >
            {(open) => (
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={isAdmin}
                onClick={open}
              >
                登録を解除
              </Button>
            )}
          </ConfirmDialog>
        </div>
        <ConfirmDialog
          title="ログアウトしますか？"
          description="この端末からログアウトします。"
          confirmLabel="ログアウト"
          onConfirm={onLogout}
        >
          {(open) => (
            <Form
              method="post"
              action="/oauth/logout"
              onSubmit={(event) => {
                event.preventDefault();
                open();
              }}
            >
              <button
                type="submit"
                className="
                  flex w-full items-center gap-2 rounded-xl px-3 py-2 text-body
                  text-danger
                  hover:bg-surface-2
                "
              >
                <LogOutIcon className="size-4" />
                ログアウト
              </button>
            </Form>
          )}
        </ConfirmDialog>
      </section>
    </>
  );
}
