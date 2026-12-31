import { useRef } from "react";
import { Link } from "react-router";

import { Avatar } from "@/app/components/ui/avatar";

import { AdminNavMenu, NavMenu } from "./nav-menu";

type Props = {
  avatarUrl?: string;
  displayName?: string;
  handle?: string;
  profileId?: string;
  isAdmin?: boolean;
};

export function Drawer({
  avatarUrl,
  displayName,
  handle,
  profileId,
  isAdmin,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="メニューを開く"
        className="
          -mx-2 flex size-12 shrink-0 items-center justify-center
          lg:hidden
        "
        onClick={() => ref.current?.showModal()}
      >
        <Avatar src={avatarUrl} size="sm" />
      </button>
      <dialog
        ref={ref}
        aria-label="メニュー"
        className="
          fixed inset-y-0 left-0 z-overlay m-0 h-full max-h-none w-72 slide-in
          bg-frame p-4 text-on-frame
          backdrop:bg-black/40
        "
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <nav className="flex flex-col gap-3">
          {profileId && (
            <Link
              to={`/${profileId}`}
              onClick={close}
              className="flex flex-col gap-2 px-4 pb-2"
            >
              <Avatar src={avatarUrl} />
              <span className="min-w-0">
                {displayName && (
                  <span className="block truncate text-heading">
                    {displayName}
                  </span>
                )}
                {handle && (
                  <span className="block truncate text-label text-on-frame-muted">
                    @{handle}
                  </span>
                )}
              </span>
            </Link>
          )}
          <NavMenu profileId={profileId} onNavigate={close} />
          {isAdmin && <AdminNavMenu onNavigate={close} />}
        </nav>
      </dialog>
    </>
  );
}
