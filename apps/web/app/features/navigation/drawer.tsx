import { useEffect, useRef, useState } from "react";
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
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();

  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="メニューを開く"
        className="
          flex size-11 shrink-0 items-center justify-center
          lg:hidden
        "
        onClick={() => setOpen(true)}
      >
        <Avatar src={avatarUrl} />
      </button>
      <dialog
        ref={ref}
        aria-label="メニュー"
        className="
          m-0 h-full max-h-none w-72 bg-frame p-4 text-on-frame
          backdrop:bg-black/40
        "
        onClick={(e) => e.target === e.currentTarget && close()}
        onClose={() => setOpen(false)}
      >
        {open && (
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
        )}
      </dialog>
    </>
  );
}
