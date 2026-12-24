import { type ReactNode, type Ref, useLayoutEffect, useRef } from "react";
import { Link } from "react-router";

import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { Avatar } from "@/app/components/ui/avatar";
import { useMe } from "@/app/features/navigation/side-nav-container";
import {
  ExternalCard,
  PostCard,
  QuotedFeed,
  QuotedPost,
  UnavailableQuote,
} from "@/app/features/post/post-card";
import { useCompose } from "@/app/features/post/post-form-container";
import { PostMedia } from "@/app/features/post/post-media";
import { PostToolbarContainer } from "@/app/features/post/post-toolbar-container";
import { ProfileLink } from "@/app/features/post/profile-link";
import { RichText } from "@/app/features/post/rich-text";
import { type TimelinePost } from "@/app/features/timeline/timeline-feed";
import { hasSensitiveLabel } from "@/app/lib/sensitive-labels";
import { useHydrated } from "@/app/lib/use-hydrated";

import { ThreadLink } from "./thread-link";
import { threadPath } from "./thread-query";

type Props = {
  thread: {
    ancestors: TimelinePost[];
    post: TimelinePost;
    replies: TimelinePost[][];
  };
  pending?: boolean;
};

function FocusedPost({
  authorAvatar,
  authorLabels,
  authorDisplayName,
  authorHandle,
  text,
  links,
  images,
  video,
  labels,
  external,
  quote,
  quoteUnavailable,
  quotedFeed,
  createdAt,
  replyCount,
  repostCount,
  quoteCount,
  likeCount,
  toolbar,
  ref,
  ...post
}: TimelinePost & { toolbar: ReactNode; ref: Ref<HTMLElement> }) {
  const hydrated = useHydrated();
  const counts = [
    { count: replyCount, label: "返信" },
    {
      count: repostCount,
      label: "リポスト",
      to: `${threadPath({ authorHandle, ...post })}/reposted-by`,
    },
    {
      count: quoteCount,
      label: "引用",
      to: `${threadPath({ authorHandle, ...post })}/quotes`,
    },
    {
      count: likeCount,
      label: "いいね",
      to: `${threadPath({ authorHandle, ...post })}/liked-by`,
    },
  ].filter(({ count }) => !!count);
  return (
    <article
      ref={ref}
      aria-label="選んだ投稿"
      data-focused-post-uri={post.uri}
      className="
        border-b border-line px-4 pt-4 pb-1
        lg:px-6 lg:pt-5 lg:pb-2
      "
    >
      <ProfileLink
        handle={authorHandle}
        className="
          flex w-fit max-w-full items-center gap-3
          hover:underline
          lg:gap-4
        "
      >
        <Avatar
          src={hasSensitiveLabel(authorLabels) ? undefined : authorAvatar}
          size="post"
        />
        <div className="min-w-0">
          <div className="truncate text-body font-bold">
            {authorDisplayName ?? authorHandle}
          </div>
          {authorDisplayName && (
            <div className="truncate text-label text-muted">
              @{authorHandle}
            </div>
          )}
        </div>
      </ProfileLink>
      <p className="mt-3 text-body-lg wrap-break-word whitespace-pre-wrap">
        {text && <RichText text={text} links={links} />}
      </p>
      <PostMedia images={images} video={video} labels={labels}>
        {external && <ExternalCard external={external} />}
      </PostMedia>
      {quote && <QuotedPost quote={quote} />}
      {quoteUnavailable && <UnavailableQuote reason={quoteUnavailable} />}
      {quotedFeed && <QuotedFeed feed={quotedFeed} />}
      {createdAt && (
        <time
          dateTime={createdAt}
          className="
            mt-2 block border-b border-line pt-1 pb-3 text-label text-muted
          "
        >
          {hydrated &&
            new Date(createdAt).toLocaleString("ja-JP", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
        </time>
      )}
      {counts.length > 0 && (
        <div className="flex gap-4 border-b border-line py-3 text-label text-muted">
          {counts.map(({ count, label, to }) => {
            const content = (
              <>
                <b className="text-ink">{count}</b> {label}
              </>
            );
            return to ? (
              <Link key={label} to={to} className="hover:underline">
                {content}
              </Link>
            ) : (
              <span key={label}>{content}</span>
            );
          })}
        </div>
      )}
      {toolbar}
    </article>
  );
}

function ReplyPrompt({ post }: { post: TimelinePost }) {
  const me = useMe();
  const openCompose = useCompose();
  return (
    <div
      className="
        flex items-center gap-3 border-b border-line px-4 py-3
        lg:gap-4 lg:px-6
      "
    >
      <Avatar src={me?.avatarUrl} />
      <button
        type="button"
        className="
          h-11 flex-1 rounded-full bg-groove px-5 text-left text-body text-muted
          hover:bg-line
        "
        onClick={() =>
          openCompose({
            type: "reply",
            uri: post.uri,
            cid: post.cid,
            post,
            root: post.replyRoot,
          })
        }
      >
        返信を書く
      </button>
    </div>
  );
}

export function ThreadView({ thread, pending }: Props) {
  const focusedRef = useRef<HTMLElement>(null);
  const pendingTopRef = useRef<number>(undefined);

  useLayoutEffect(() => {
    if (window.scrollY > 0) return;
    const top = focusedRef.current?.getBoundingClientRect().top ?? 0;
    if (pending) {
      pendingTopRef.current = top;
    } else if (pendingTopRef.current !== undefined) {
      window.scrollBy(0, top - pendingTopRef.current);
      pendingTopRef.current = undefined;
    }
  }, [pending]);

  const postCard = ({
    post,
    connectedAbove,
    connectedBelow,
  }: {
    post: TimelinePost;
    connectedAbove: boolean;
    connectedBelow: boolean;
  }) => (
    <PostCard
      key={post.uri}
      {...post}
      connectedAbove={connectedAbove}
      connectedBelow={connectedBelow}
      toolbar={<PostToolbarContainer {...post} />}
      threadLink={<ThreadLink post={post} />}
    />
  );
  return (
    <>
      {thread.ancestors.map((post, i) =>
        postCard({ post, connectedAbove: i > 0, connectedBelow: true }),
      )}
      <FocusedPost
        key={thread.post.uri}
        ref={focusedRef}
        {...thread.post}
        toolbar={<PostToolbarContainer {...thread.post} deleteRedirectTo="/" />}
      />
      <ReplyPrompt post={thread.post} />
      {pending ? (
        <PostsSkeleton count={2} />
      ) : (
        thread.replies.map((chain) =>
          chain.map((post, i) =>
            postCard({
              post,
              connectedAbove: i > 0,
              connectedBelow: i < chain.length - 1,
            }),
          ),
        )
      )}
    </>
  );
}
