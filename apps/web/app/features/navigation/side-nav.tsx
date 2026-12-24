import { clsx } from "clsx";
import { Link } from "react-router";

import { Avatar } from "@/app/components/ui/avatar";
import { buttonClass } from "@/app/components/ui/button";
import { ComposeButton } from "@/app/features/post/post-form-container";

import { Brand } from "./brand";
import { AdminNavMenu, navItemClass, NavMenu } from "./nav-menu";

type Props = {
  serverHost?: string;
  profileId?: string;
  avatarUrl?: string;
  handle?: string;
  isAdmin?: boolean;
};

export function SideNav({
  serverHost,
  profileId,
  avatarUrl,
  handle,
  isAdmin,
}: Props) {
  return (
    <nav className="flex h-full flex-col gap-4 py-6">
      <div className="px-4">
        <Brand serverHost={serverHost} />
      </div>
      <div
        className="
          flex min-h-0 flex-1 scrollbar-none flex-col gap-3 overflow-y-auto
        "
      >
        <NavMenu profileId={profileId} />
        <ComposeButton
          className={clsx(
            buttonClass({ variant: "sky", size: "lg" }),
            "w-full",
          )}
        >
          新規投稿
        </ComposeButton>
        {isAdmin && (
          <div className="mt-auto">
            <AdminNavMenu />
          </div>
        )}
      </div>
      <Link to={`/${profileId}`} className={navItemClass}>
        <Avatar src={avatarUrl} size="sm" />
        {handle && (
          <span className="min-w-0 flex-1 truncate text-label">@{handle}</span>
        )}
      </Link>
    </nav>
  );
}
