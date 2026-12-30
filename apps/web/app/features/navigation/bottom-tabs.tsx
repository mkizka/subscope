import { BellIcon, CircleUserIcon, HomeIcon, SearchIcon } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";

import { Badge } from "@/app/components/ui/badge";
import { ComposeLink } from "@/app/features/post/post-form-container";
import { useReloadTimeline } from "@/app/lib/use-reload-timeline";

type Props = {
  profileId?: string;
  unreadCount: number;
};

function Tab({
  to,
  icon,
  label,
  children,
  onClick,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  children?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={to}
      end
      onClick={onClick}
      aria-label={label}
      className={({ isActive }) =>
        `relative flex items-center justify-center rounded-full ${isActive ? "text-brand" : "text-muted"}`
      }
    >
      {icon}
      {children}
    </NavLink>
  );
}

export function BottomTabs({ profileId, unreadCount }: Props) {
  const reloadTimeline = useReloadTimeline();
  return (
    <nav
      aria-label="タブバー"
      className="
        fixed inset-x-4 bottom-3 z-nav grid h-14 grid-cols-5 rounded-full border
        border-line bg-surface px-2 shadow-lg [view-transition-name:tabs]
        lg:hidden
      "
    >
      <Tab
        to="/"
        label="ホーム"
        icon={<HomeIcon className="size-6" />}
        onClick={() => reloadTimeline()}
      />
      <Tab to="/search" label="検索" icon={<SearchIcon className="size-6" />} />
      <ComposeLink
        className="
          flex size-10 press items-center justify-center place-self-center
          rounded-full bg-brand text-on-brand
          hover:opacity-90
        "
      />
      <Tab
        to="/notifications"
        label="通知"
        icon={<BellIcon className="size-6" />}
      >
        {unreadCount > 0 && (
          <span className="absolute top-1 left-1/2 ml-1">
            <Badge variant="count">{unreadCount}</Badge>
          </span>
        )}
      </Tab>
      <Tab
        to={profileId ? `/${profileId}` : "/"}
        label="プロフィール"
        icon={<CircleUserIcon className="size-6" />}
      />
    </nav>
  );
}
