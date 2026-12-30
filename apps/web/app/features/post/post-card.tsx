import { clsx } from "clsx";
import {
  HeartIcon,
  type LucideIcon,
  MessageCircleIcon,
  PinIcon,
  RepeatIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { Avatar } from "@/app/components/ui/avatar";
import { Badge } from "@/app/components/ui/badge";
import { hasSensitiveLabel } from "@/app/lib/sensitive-labels";
import { useHydrated } from "@/app/lib/use-hydrated";
import { useIsPageShown } from "@/app/lib/use-post-transition";

import type { PostImage } from "./post-images";
import { PostMedia } from "./post-media";
import type { PostVideoData } from "./post-video";
import { ProfileLink } from "./profile-link";
import { RichText, type TextLink } from "./rich-text";

export type PostCardProps = {
  uri?: string;
  authorAvatar?: string;
  authorLabels?: string[];
  authorDisplayName?: string;
  authorHandle: string;
  text?: string;
  links?: TextLink[];
  replyCount?: number;
  repostCount?: number;
  likeCount?: number;
  quoteCount?: number;
  createdAt?: string;
  images?: PostImage[];
  video?: PostVideoData;
  labels?: string[];
  external?: {
    uri: string;
    title: string;
    description: string;
    thumb?: string;
  };
  quote?: {
    authorAvatar?: string;
    authorLabels?: string[];
    authorDisplayName?: string;
    authorHandle: string;
    text?: string;
    links?: TextLink[];
    images?: PostImage[];
    video?: PostVideoData;
    labels?: string[];
    threadPath?: string;
    external?: NonNullable<PostCardProps["external"]>;
  };
  quoteUnavailable?: "notFound" | "blocked" | "detached";
  quotedFeed?: {
    avatar?: string;
    displayName: string;
    creatorHandle: string;
    description?: string;
    url: string;
  };
  reasonRepost?: {
    byDisplayName?: string;
    byHandle: string;
  };
  reasonPin?: boolean;
  toolbar?: ReactNode;
  threadLink?: ReactNode;
  connectedAbove?: boolean;
  connectedBelow?: boolean;
};

export function formatRelativeTime(dateString: string) {
  const now = Date.now();
  const date = new Date(dateString).getTime();
  const diffSeconds = Math.floor((now - date) / 1000);

  if (diffSeconds < 60) return `${diffSeconds}秒`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}分`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}時間`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}日`;
  return new Date(dateString).toLocaleDateString("ja-JP");
}

function CountChip(props: { Icon: LucideIcon; count?: number; label: string }) {
  if (!props.count) return null;
  return (
    <span title={`${props.count}件の${props.label}`}>
      <Badge>
        <props.Icon className="mr-1 size-4" />
        {props.count}
      </Badge>
    </span>
  );
}

const unavailableLabels = {
  notFound: "引用元の投稿は削除されました",
  blocked: "ブロックされた投稿のため表示できません",
  detached: "投稿者により引用が解除されました",
};

export function UnavailableQuote({
  reason,
}: {
  reason: NonNullable<PostCardProps["quoteUnavailable"]>;
}) {
  return (
    <blockquote className="mt-2 rounded-2xl bg-surface-2 px-4 py-3 text-label text-muted">
      {unavailableLabels[reason]}
    </blockquote>
  );
}

export function QuotedPost({
  quote,
}: {
  quote: NonNullable<PostCardProps["quote"]>;
}) {
  return (
    <blockquote className="relative mt-2 rounded-2xl bg-surface-2 px-4 py-3">
      {quote.threadPath && (
        <Link
          to={quote.threadPath}
          aria-label="引用された投稿のスレッドを開く"
          className="absolute inset-0 rounded-2xl"
        />
      )}
      <div className="flex items-center gap-2 text-label">
        <Avatar
          src={
            hasSensitiveLabel(quote.authorLabels)
              ? undefined
              : quote.authorAvatar
          }
          size="xs"
        />
        <span className="truncate font-bold">
          {quote.authorDisplayName ?? quote.authorHandle}
        </span>
        {quote.authorDisplayName && (
          <span className="truncate text-muted">@{quote.authorHandle}</span>
        )}
      </div>
      <p className="text-label wrap-break-word whitespace-pre-wrap">
        {quote.text && <RichText text={quote.text} links={quote.links} />}
      </p>
      <PostMedia
        images={quote.images}
        video={quote.video}
        labels={quote.labels}
      >
        {quote.external && <ExternalCard external={quote.external} />}
      </PostMedia>
    </blockquote>
  );
}

export function QuotedFeed({
  feed,
}: {
  feed: NonNullable<PostCardProps["quotedFeed"]>;
}) {
  return (
    <blockquote className="relative mt-2 rounded-2xl bg-surface-2 px-4 py-3">
      <a
        href={feed.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="フィードをBlueskyで開く"
        className="absolute inset-0 rounded-2xl"
      />
      <div className="flex items-center gap-2 text-label">
        <Avatar src={feed.avatar} size="xs" />
        <span className="truncate font-bold">{feed.displayName}</span>
      </div>
      <div className="text-caption text-muted">
        フィード by @{feed.creatorHandle}
      </div>
      {feed.description && (
        <p className="text-label wrap-break-word whitespace-pre-wrap">
          {feed.description}
        </p>
      )}
    </blockquote>
  );
}

const tweetHosts = ["x.com", "twitter.com", "mobile.twitter.com"];

function getTweetId(uri: string) {
  if (!URL.canParse(uri)) return undefined;
  const url = new URL(uri);
  if (!tweetHosts.includes(url.hostname.replace(/^www\./, ""))) {
    return undefined;
  }
  return url.pathname.match(/^\/[^/]+\/status\/(\d+)/)?.[1];
}

type TwitterWidgets = { widgets: { load: (element: HTMLElement) => void } };

declare global {
  interface Window {
    twttr?: TwitterWidgets;
  }
}

let widgetsReady: Promise<TwitterWidgets> | undefined;

function loadWidgets() {
  widgetsReady ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://platform.twitter.com/widgets.js";
    script.onload = () => {
      if (window.twttr) resolve(window.twttr);
      else reject(new Error("twttr is not defined"));
    };
    script.onerror = reject;
    document.head.append(script);
  });
  return widgetsReady;
}

function TweetEmbed({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const blockquote = document.createElement("blockquote");
    blockquote.className = "twitter-tweet";
    blockquote.dataset.dnt = "true";
    const link = document.createElement("a");
    link.href = `https://twitter.com/i/status/${id}`;
    blockquote.append(link);
    container.append(blockquote);
    void loadWidgets().then((twttr) => twttr.widgets.load(container));
    return () => container.replaceChildren();
  }, [id]);

  return <div ref={ref} data-tweet-id={id} className="relative mt-2" />;
}

export function ExternalCard({
  external,
}: {
  external: NonNullable<PostCardProps["external"]>;
}) {
  const tweetId = getTweetId(external.uri);
  if (tweetId) {
    return <TweetEmbed id={tweetId} />;
  }
  return (
    <a
      href={external.uri}
      target="_blank"
      rel="noopener noreferrer"
      className="
        relative mt-2 block overflow-hidden rounded-2xl bg-surface-2
        hover:bg-groove
      "
    >
      {external.thumb && (
        <img
          src={external.thumb}
          alt=""
          className="aspect-video w-full object-cover"
        />
      )}
      <div className="px-4 py-3">
        <div className="truncate text-caption text-muted">
          {URL.canParse(external.uri)
            ? new URL(external.uri).host
            : external.uri}
        </div>
        <div className="line-clamp-2 text-label font-bold">
          {external.title}
        </div>
        <div className="line-clamp-2 text-label">{external.description}</div>
      </div>
    </a>
  );
}

export function PostCard({
  uri,
  authorAvatar,
  authorLabels,
  authorDisplayName,
  authorHandle,
  text,
  links,
  replyCount,
  repostCount,
  likeCount,
  createdAt,
  images,
  video,
  labels,
  external,
  quote,
  quoteUnavailable,
  quotedFeed,
  reasonRepost,
  reasonPin,
  toolbar,
  threadLink,
  connectedAbove,
  connectedBelow,
}: PostCardProps) {
  const hydrated = useHydrated();
  const pageShown = useIsPageShown();
  const [appearing] = useState(pageShown);
  return (
    <article
      data-post-uri={uri}
      className={clsx(
        `
          relative border-line px-4 pt-4 pb-1
          hover:bg-surface-2
          lg:px-6 lg:pt-5 lg:pb-2
        `,
        appearing && "motion-safe:animate-appear",
        !connectedBelow && "border-b",
      )}
    >
      {connectedAbove && (
        <span
          data-testid="thread-line"
          className="
            absolute top-0 left-9 h-3 w-0.5 -translate-x-1/2 bg-line
            lg:left-12 lg:h-4
          "
        />
      )}
      {connectedBelow && (
        <span
          data-testid="thread-line"
          className="
            absolute top-15 bottom-0 left-9 w-0.5 -translate-x-1/2 bg-line
            lg:top-18 lg:left-12
          "
        />
      )}
      {threadLink}
      {reasonPin && (
        <div
          className="
            mb-0.5 flex items-center gap-1 pl-8 text-caption text-muted
            lg:pl-11
          "
        >
          <PinIcon className="size-4 shrink-0" />
          <span>ピン留め</span>
        </div>
      )}
      {reasonRepost && (
        <div
          className="
            mb-0.5 flex items-center gap-1 pl-8 text-caption text-muted
            lg:pl-11
          "
        >
          <RepeatIcon className="size-4 shrink-0" />
          <ProfileLink
            handle={reasonRepost.byHandle}
            className="
              relative truncate
              hover:underline
            "
          >
            {reasonRepost.byDisplayName ?? reasonRepost.byHandle}がリポスト
          </ProfileLink>
        </div>
      )}
      <div
        className="
          flex gap-3
          lg:gap-4
        "
      >
        <ProfileLink
          handle={authorHandle}
          aria-label={authorDisplayName ?? authorHandle}
          className="relative shrink-0 self-start"
        >
          <Avatar
            src={hasSensitiveLabel(authorLabels) ? undefined : authorAvatar}
            size="post"
          />
        </ProfileLink>
        <div className="min-w-0 flex-1 text-label">
          <div className="flex items-baseline gap-2">
            <ProfileLink
              handle={authorHandle}
              className="
                relative truncate text-body font-bold
                hover:underline
              "
            >
              {authorDisplayName ?? authorHandle}
            </ProfileLink>
            {authorDisplayName && (
              <span className="min-w-0 truncate text-label text-muted">
                @{authorHandle}
              </span>
            )}
            <span className="ml-auto shrink-0 text-label text-muted">
              {createdAt
                ? hydrated && formatRelativeTime(createdAt)
                : "日時不明"}
            </span>
          </div>
          <p className="text-body wrap-break-word whitespace-pre-wrap">
            {text && <RichText text={text} links={links} />}
          </p>
          <PostMedia images={images} video={video} labels={labels}>
            {external && <ExternalCard external={external} />}
          </PostMedia>
          {quote && <QuotedPost quote={quote} />}
          {quoteUnavailable && <UnavailableQuote reason={quoteUnavailable} />}
          {quotedFeed && <QuotedFeed feed={quotedFeed} />}
          {toolbar ?? (
            <>
              <div
                className="
                  mt-1 flex gap-1
                  empty:hidden
                "
              >
                <CountChip
                  Icon={RepeatIcon}
                  count={repostCount}
                  label="リポスト"
                />
                <CountChip Icon={HeartIcon} count={likeCount} label="いいね" />
              </div>
              {!!replyCount && (
                <div
                  className="
                    mt-1 flex items-center gap-1 text-label font-bold text-brand
                  "
                >
                  <MessageCircleIcon className="size-4" />
                  {replyCount}件の返信
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
