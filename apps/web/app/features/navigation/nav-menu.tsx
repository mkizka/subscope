import {
  BellIcon,
  CircleUserIcon,
  ExternalLinkIcon,
  HomeIcon,
  ListIcon,
  ListTodoIcon,
  MailIcon,
  SearchIcon,
  ServerIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  UsersIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";

import { useReloadTimeline } from "@/app/lib/use-reload-timeline";

export const navItemClass = `
  flex h-12 items-center gap-3 rounded-full px-4 text-body
  not-aria-[current=page]:hover:bg-current/10
`;

function Item({
  to,
  icon,
  children,
  onNavigate,
}: {
  to: string;
  icon: ReactNode;
  children: ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <li>
      <NavLink
        to={to}
        end
        onClick={onNavigate}
        className={({ isActive }) =>
          `${navItemClass} ${isActive ? "bg-on-frame font-bold text-on-sky dark:bg-sky" : ""}`
        }
      >
        {icon}
        {children}
      </NavLink>
    </li>
  );
}

export function NavMenu({
  profileId,
  onNavigate,
}: {
  profileId?: string;
  onNavigate?: () => void;
}) {
  const p = { onNavigate };
  const reloadTimeline = useReloadTimeline();
  return (
    <ul className="flex flex-col gap-1">
      <Item
        to="/"
        icon={<HomeIcon className="size-6" />}
        {...p}
        onNavigate={() => {
          onNavigate?.();
          reloadTimeline();
        }}
      >
        ホーム
      </Item>
      <Item to="/search" icon={<SearchIcon className="size-6" />} {...p}>
        検索
      </Item>
      <Item to="/notifications" icon={<BellIcon className="size-6" />} {...p}>
        通知
      </Item>
      {profileId && (
        <>
          <Item to="/lists" icon={<ListIcon className="size-6" />} {...p}>
            リスト
          </Item>
          <Item
            to={`/${profileId}`}
            icon={<CircleUserIcon className="size-6" />}
            {...p}
          >
            プロフィール
          </Item>
        </>
      )}
      <Item to="/server" icon={<ServerIcon className="size-6" />} {...p}>
        サーバー
      </Item>
      <Item to="/settings" icon={<SettingsIcon className="size-6" />} {...p}>
        設定
      </Item>
    </ul>
  );
}

export function AdminNavMenu({ onNavigate }: { onNavigate?: () => void }) {
  const p = { onNavigate };
  return (
    <section>
      <h2 className="px-4 py-2 text-caption text-on-frame-muted">
        サーバー管理
      </h2>
      <ul className="flex flex-col gap-1">
        <Item
          to="/admin/server-members"
          icon={<UsersIcon className="size-6" />}
          {...p}
        >
          アカウント管理
        </Item>
        <Item
          to="/admin/invite-codes"
          icon={<MailIcon className="size-6" />}
          {...p}
        >
          招待コード
        </Item>
        <Item
          to="/admin/settings"
          icon={<SlidersHorizontalIcon className="size-6" />}
          {...p}
        >
          サーバー設定
        </Item>
        <li>
          <a
            href="/admin/bull-board"
            target="_blank"
            rel="noreferrer"
            className={navItemClass}
          >
            <ListTodoIcon className="size-6" />
            ジョブキュー
            <ExternalLinkIcon
              className="size-4"
              aria-hidden
              data-testid="external-link-icon"
            />
          </a>
        </li>
      </ul>
    </section>
  );
}
