import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { Avatar } from "@/app/components/ui/avatar";

import { HeaderBar } from "./header-bar";
import { AdminNavMenu, NavMenu } from "./nav-menu";

type Props = {
  avatarUrl?: string;
  displayName?: string;
  handle?: string;
  profileId?: string;
  isAdmin?: boolean;
};

export function MobileHeader({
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
    <HeaderBar>
      <button
        type="button"
        aria-label="メニューを開く"
        className="flex size-10 items-center justify-center"
        onClick={() => setOpen(true)}
      >
        <Avatar src={avatarUrl} size="sm" />
      </button>
      <img
        src={`${import.meta.env.BASE_URL}favicon.svg`}
        alt="Subscope"
        className="mx-auto size-8"
      />
      <dialog
        ref={ref}
        aria-label="メニュー"
        className="
          m-0 h-full max-h-none w-72 bg-surface p-4 text-ink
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
                className="flex flex-col gap-2 border-b border-line px-3 pb-4"
              >
                <Avatar src={avatarUrl} />
                <span className="min-w-0">
                  {displayName && (
                    <span className="block truncate text-heading">
                      {displayName}
                    </span>
                  )}
                  {handle && (
                    <span className="block truncate text-label text-muted">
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
    </HeaderBar>
  );
}
