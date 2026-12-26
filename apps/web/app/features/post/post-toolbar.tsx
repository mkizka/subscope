import { clsx } from "clsx";
import {
  CopyIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  HeartIcon,
  LinkIcon,
  type LucideIcon,
  MessageCircleIcon,
  PinIcon,
  PinOffIcon,
  QuoteIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react";
import { type ComponentProps, useState } from "react";

import { ConfirmDialog } from "@/app/components/confirm-dialog";
import { Menu, menuItemClass, PopoverMenu } from "@/app/components/ui/menu";

type Props = {
  replyCount?: number;
  repostCount?: number;
  likeCount?: number;
  liked: boolean;
  reposted: boolean;
  likeBusy?: boolean;
  repostBusy?: boolean;
  deleteBusy?: boolean;
  pinned?: boolean;
  pinBusy?: boolean;
  onLike: () => void;
  onRepost: () => void;
  onReply: () => void;
  onQuote: () => void;
  onCopyLink: () => void;
  blueskyUrl: string;
  onCopyBlueskyLink: () => void;
  onPin?: () => void;
  onDelete?: () => void;
};

type ToolbarButtonProps = {
  label: string;
  Icon: LucideIcon;
  count?: number;
  pressed?: boolean;
  fillWhenPressed?: boolean;
  busy?: boolean;
} & Pick<ComponentProps<"button">, "onClick" | "popoverTarget" | "style">;

function ToolbarButton({
  label,
  Icon,
  count,
  pressed,
  fillWhenPressed,
  busy,
  onClick,
  ...props
}: ToolbarButtonProps) {
  const [popping, setPopping] = useState(false);
  return (
    <button
      type="button"
      data-write
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={busy}
      className={clsx(
        `
          inline-flex h-10 min-w-18 press items-center gap-1.5 rounded-full
          px-2.5 text-label
          hover:bg-current/10
          aria-disabled:cursor-not-allowed
        `,
        pressed && "text-brand",
      )}
      onClick={(e) => {
        setPopping(!pressed);
        onClick?.(e);
      }}
      {...props}
    >
      <Icon
        className={clsx(
          "size-5",
          pressed && fillWhenPressed && "fill-current",
          pressed && fillWhenPressed && popping && "motion-safe:animate-pop",
        )}
      />
      {!!count && <span title={`${count}件の${label}`}>{count}</span>}
    </button>
  );
}

export function PostToolbar({
  replyCount,
  repostCount,
  likeCount,
  liked,
  reposted,
  likeBusy,
  repostBusy,
  deleteBusy,
  pinned,
  pinBusy,
  onLike,
  onRepost,
  onReply,
  onQuote,
  onCopyLink,
  blueskyUrl,
  onCopyBlueskyLink,
  onPin,
  onDelete,
}: Props) {
  return (
    <div className="relative -mx-2.5 mt-1 flex gap-2 text-muted">
      <ToolbarButton
        label="返信"
        Icon={MessageCircleIcon}
        count={replyCount}
        onClick={onReply}
      />
      <PopoverMenu
        align="left"
        renderTrigger={({ popoverTarget, style }) => (
          <ToolbarButton
            label="リポスト"
            Icon={RepeatIcon}
            count={repostCount}
            pressed={reposted}
            busy={repostBusy}
            popoverTarget={repostBusy ? undefined : popoverTarget}
            style={style}
          />
        )}
      >
        <button type="button" className={menuItemClass} onClick={onRepost}>
          <RepeatIcon className="size-4" />
          {reposted ? "リポストを取り消す" : "リポスト"}
        </button>
        <button type="button" className={menuItemClass} onClick={onQuote}>
          <QuoteIcon className="size-4" />
          引用
        </button>
      </PopoverMenu>
      <ToolbarButton
        label="いいね"
        Icon={HeartIcon}
        count={likeCount}
        pressed={liked}
        fillWhenPressed
        busy={likeBusy}
        onClick={onLike}
      />
      <ConfirmDialog
        title="投稿を削除"
        description="この投稿を削除しますか？"
        confirmLabel="削除"
        danger
        onConfirm={() => onDelete?.()}
      >
        {(open) => (
          <div className="ml-auto">
            <Menu
              label="投稿のメニュー"
              size="md"
              trigger={<EllipsisIcon className="size-5" />}
            >
              <button
                type="button"
                className={menuItemClass}
                onClick={onCopyLink}
              >
                <LinkIcon className="size-4" />
                リンクをコピー
              </button>
              <a
                href={blueskyUrl}
                target="_blank"
                rel="noreferrer"
                className={menuItemClass}
              >
                <ExternalLinkIcon className="size-4" />
                Blueskyで見る
              </a>
              <button
                type="button"
                className={menuItemClass}
                onClick={onCopyBlueskyLink}
              >
                <CopyIcon className="size-4" />
                Blueskyのリンクをコピー
              </button>
              {onPin && (
                <button
                  type="button"
                  className={menuItemClass}
                  data-write
                  disabled={pinBusy}
                  onClick={onPin}
                >
                  {pinned ? (
                    <PinOffIcon className="size-4" />
                  ) : (
                    <PinIcon className="size-4" />
                  )}
                  {pinned ? "ピン留めを外す" : "プロフィールにピン留め"}
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className={`
                    ${menuItemClass}
                    text-danger
                  `}
                  data-write
                  disabled={deleteBusy}
                  onClick={open}
                >
                  <Trash2Icon className="size-4" />
                  削除
                </button>
              )}
            </Menu>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
