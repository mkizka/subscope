import { LoaderCircle } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";

import { PostCard, type PostCardProps } from "@/app/features/post/post-card";
import {
  PostToolbarContainer,
  useDeletedPostUris,
} from "@/app/features/post/post-toolbar-container";
import { ThreadLink } from "@/app/features/thread/thread-link";
import { threadPath } from "@/app/features/thread/thread-query";

export type TimelinePost = Omit<PostCardProps, "toolbar"> & {
  uri: string;
  cid: string;
  viewerLike?: string;
  viewerRepost?: string;
  viewerPinned?: boolean;
  replyRoot?: { uri: string; cid: string };
  replyParentUri?: string;
};

type Props = {
  posts: TimelinePost[];
  refreshing?: boolean;
  empty?: ReactNode;
};

const postKey = (post: TimelinePost) =>
  `${post.uri}-${post.reasonRepost?.byHandle ?? ""}`;

function uniquePosts(posts: TimelinePost[]) {
  const seen = new Set<string>();
  return posts.filter((post) => {
    const key = postKey(post);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function groupThreads(posts: TimelinePost[]) {
  const byUri = new Map<string, number>();
  posts.forEach((post, i) => {
    if (!byUri.has(post.uri)) byUri.set(post.uri, i);
  });
  const childOf = new Map<number, number>();
  const isChild = new Set<number>();
  posts.forEach((post, i) => {
    const parent = byUri.get(post.replyParentUri ?? "");
    if (parent === undefined || parent === i || childOf.has(parent)) return;
    childOf.set(parent, i);
    isChild.add(i);
  });
  const groups: { index: number; key: string; posts: TimelinePost[] }[] = [];
  posts.forEach((post, i) => {
    if (isChild.has(i)) return;
    const chain = [i];
    for (let c = childOf.get(i); c !== undefined; c = childOf.get(c)) {
      chain.push(c);
    }
    groups.push({
      index: Math.min(...chain),
      key: postKey(post),
      posts: chain.flatMap((j) => posts[j] ?? []),
    });
  });
  return groups.sort((a, b) => a.index - b.index);
}

function OmittedPosts({ count, to }: { count: number; to: string }) {
  return (
    <Link
      to={to}
      data-testid="omitted-posts"
      className="
        flex items-center gap-7 px-4 py-2 text-caption text-brand
        hover:bg-surface-2
        lg:gap-9 lg:px-6
      "
    >
      <span
        className="
          ml-5 h-6 w-0 -translate-x-1/2 border-l-2 border-dotted border-line
          lg:ml-6
        "
      />
      <span className="underline">{count}件の投稿</span>
    </Link>
  );
}

export function TimelineFeed({
  posts,
  refreshing = false,
  empty = (
    <p className="py-8 text-center text-label text-muted">
      タイムラインに投稿がありません
    </p>
  ),
}: Props) {
  const deletedUris = useDeletedPostUris();
  const visiblePosts = uniquePosts(posts).filter(
    (post) => !deletedUris.has(post.uri),
  );
  return (
    <section>
      {refreshing && (
        <div className="sticky top-(--header-bottom) z-raised h-0 transition-[top]">
          <div
            className="
              pointer-events-none absolute inset-x-0 top-2 flex justify-center
            "
          >
            <div
              role="status"
              aria-label="タイムラインを更新中"
              className="
                flex items-center gap-2 rounded-full border border-line
                bg-surface py-1.5 pr-3.5 pl-2.5 text-caption shadow-lg
              "
            >
              <LoaderCircle className="size-4 animate-spin text-brand" />
              更新中
            </div>
          </div>
        </div>
      )}
      {visiblePosts.length === 0 && empty}
      {groupThreads(visiblePosts).map(({ key, posts: group }) => {
        const omitted = Math.max(group.length - 3, 0);
        return (
          <Fragment key={key}>
            {group.map((post, i) => {
              if (omitted > 0 && i > 0 && i < group.length - 2) return null;
              return (
                <Fragment key={postKey(post)}>
                  {omitted > 0 && i === group.length - 2 && (
                    <OmittedPosts
                      count={omitted}
                      to={threadPath(group.at(-1) ?? post)}
                    />
                  )}
                  <PostCard
                    {...post}
                    connectedAbove={i > 0}
                    connectedBelow={i < group.length - 1}
                    threadLink={<ThreadLink post={post} />}
                    toolbar={<PostToolbarContainer {...post} />}
                  />
                </Fragment>
              );
            })}
          </Fragment>
        );
      })}
    </section>
  );
}
