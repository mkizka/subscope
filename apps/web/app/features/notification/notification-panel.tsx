import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import {
  AtSignIcon,
  HeartIcon,
  MessageCircleIcon,
  QuoteIcon,
  Repeat2Icon,
  UserPlusIcon,
} from "lucide-react";
import { SettingsIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { InfiniteScrollTrigger } from "@/app/components/infinite-scroll-trigger";
import { PageHeader } from "@/app/components/page-header";
import { NotificationsSkeleton } from "@/app/components/rows-skeleton";
import { Avatar } from "@/app/components/ui/avatar";
import { buttonClass } from "@/app/components/ui/button";
import { DrawerContainer } from "@/app/features/navigation/drawer-container";
import { ProfileLink } from "@/app/features/post/profile-link";

type Notification = {
  uri: string;
  authorName: string;
  authorHandle: string;
  avatarUrl?: string;
  reason: string;
  text?: string;
  isRead: boolean;
  path: string;
};

type Props = {
  pushPrompt?: ReactNode;
  notifications: Notification[];
  onLoadMore: () => void;
  hasNextPage: boolean;
  loadMoreFailed?: boolean;
  isLoading?: boolean;
};

const reasons: Record<
  string,
  { label: string; name: string; icon: LucideIcon; color?: string }
> = {
  like: {
    label: "さんがいいねしました",
    name: "いいね",
    icon: HeartIcon,
  },
  repost: {
    label: "さんがリポストしました",
    name: "リポスト",
    icon: Repeat2Icon,
    color: "text-repost",
  },
  follow: {
    label: "さんにフォローされました",
    name: "フォロー",
    icon: UserPlusIcon,
  },
  reply: {
    label: "さんが返信しました",
    name: "返信",
    icon: MessageCircleIcon,
  },
  quote: {
    label: "さんが引用しました",
    name: "引用",
    icon: QuoteIcon,
  },
  mention: {
    label: "さんがメンションしました",
    name: "メンション",
    icon: AtSignIcon,
  },
};

export function NotificationPanel({
  pushPrompt,
  notifications,
  onLoadMore,
  hasNextPage,
  loadMoreFailed,
  isLoading,
}: Props) {
  return (
    <section aria-label="通知">
      <PageHeader>
        <DrawerContainer />
        <h1 className="flex-1 text-title">通知</h1>
        <Link
          to="/settings"
          aria-label="通知の設定"
          className={buttonClass({ variant: "ghost" })}
        >
          <SettingsIcon className="size-6" />
        </Link>
      </PageHeader>
      {pushPrompt}
      {isLoading ? (
        <NotificationsSkeleton />
      ) : notifications.length === 0 ? (
        <p className="py-8 text-center text-label text-muted">
          通知はまだありません
        </p>
      ) : (
        <ul>
          {notifications.map((notification) => {
            const reason = reasons[notification.reason];
            const Icon = reason?.icon;
            return (
              <li
                key={notification.uri}
                className={clsx(
                  `
                    relative fill-header-gap flex gap-3 border-b border-line p-4
                    hover:bg-surface-2
                    lg:gap-4 lg:px-6
                  `,
                  !notification.isRead && "bg-surface-2",
                )}
              >
                <Link
                  to={notification.path}
                  aria-label="通知を開く"
                  className="absolute inset-0"
                />
                <div className="relative shrink-0 self-start">
                  <ProfileLink
                    handle={notification.authorHandle}
                    aria-label={notification.authorName}
                  >
                    <Avatar src={notification.avatarUrl} size="lg" />
                  </ProfileLink>
                  {Icon && (
                    <span
                      className="
                        pointer-events-none absolute -right-1.5 -bottom-1.5 flex
                        size-6.5 items-center justify-center rounded-full
                        bg-surface
                      "
                    >
                      <Icon
                        role="img"
                        aria-label={reason.name}
                        className={clsx("size-4", reason.color ?? "text-brand")}
                      />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-body">
                    <ProfileLink
                      handle={notification.authorHandle}
                      className="
                        relative font-bold
                        hover:underline
                      "
                    >
                      {notification.authorName}
                    </ProfileLink>
                    {reason?.label}
                  </p>
                  {notification.authorName !== notification.authorHandle && (
                    <p className="text-label text-muted">
                      @{notification.authorHandle}
                    </p>
                  )}
                  {notification.text && (
                    <p
                      className="
                        mt-1 text-label wrap-break-word whitespace-pre-wrap
                        text-muted
                      "
                    >
                      {notification.text}
                    </p>
                  )}
                </div>
                {!notification.isRead && (
                  <span
                    role="img"
                    aria-label="未読"
                    className="mt-2 size-2.5 shrink-0 rounded-full bg-brand"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <InfiniteScrollTrigger
        onIntersect={onLoadMore}
        enabled={hasNextPage}
        failed={loadMoreFailed}
      />
    </section>
  );
}
