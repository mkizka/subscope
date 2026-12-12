import { useRef } from "react";

import { Avatar } from "@/app/components/ui/avatar";

import { HeaderBar } from "./header-bar";
import { AdminNavMenu, NavMenu } from "./nav-menu";

type Props = {
  avatarUrl?: string;
  profileId?: string;
  isAdmin?: boolean;
};

export function MobileHeader({ avatarUrl, profileId, isAdmin }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <HeaderBar>
      <button
        type="button"
        aria-label="メニューを開く"
        className="flex size-10 items-center justify-center"
        onClick={() => ref.current?.showModal()}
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
      >
        <nav className="flex flex-col gap-3">
          <NavMenu profileId={profileId} onNavigate={close} />
          {isAdmin && <AdminNavMenu onNavigate={close} />}
        </nav>
      </dialog>
    </HeaderBar>
  );
}
