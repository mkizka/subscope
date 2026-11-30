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
import { NotificationsSkeleton } from "@/app/components/rows-skeleton";
import { Avatar } from "@/app/components/ui/avatar";
import { buttonClass } from "@/app/components/ui/button";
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
  isLoading,
}: Props) {
  return (
    <section aria-label="通知">
      <div
        className="
          flex items-center justify-between border-b border-line py-1 pr-2 pl-4
        "
      >
        <h2 className="text-title">通知</h2>
        <Link
          to="/settings"
          aria-label="通知の設定"
          className={buttonClass({ variant: "ghost" })}
        >
          <SettingsIcon className="size-6" />
        </Link>
      </div>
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
                    relative flex gap-3 border-b border-line px-4 py-3
                    hover:bg-surface-2
                  `,
                  !notification.isRead && "bg-surface-2",
                )}
              >
                <Link
                  to={notification.path}
                  aria-label="通知を開く"
                  className="absolute inset-0"
                />
                <div className="flex w-10 shrink-0 justify-end pt-2">
                  {Icon && (
                    <Icon
                      role="img"
                      aria-label={reason.name}
                      className={clsx("size-6", reason.color ?? "text-brand")}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <ProfileLink
                    handle={notification.authorHandle}
                    aria-label={notification.authorName}
                    className="relative block w-fit"
                  >
                    <Avatar src={notification.avatarUrl} />
                  </ProfileLink>
                  <p className="mt-2 text-body">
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
                  <p className="text-label text-muted">
                    @{notification.authorHandle}
                  </p>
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
              </li>
            );
          })}
        </ul>
      )}
      <InfiniteScrollTrigger onIntersect={onLoadMore} enabled={hasNextPage} />
    </section>
  );
}
