import { AtUri } from "@atproto/syntax";
import {
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { z } from "zodV4";

import { useMe } from "@/app/features/navigation/side-nav-container";
import type { TimelinePost } from "@/app/features/timeline/timeline-feed";
import { fetchJson } from "@/app/lib/fetch-json";
import { useRecordToggle } from "@/app/lib/use-record-toggle";

import { useCompose, useMinReplyCount } from "./post-form-container";
import { PostToolbar } from "./post-toolbar";

export const reactionSchema = z.object({
  type: z.enum(["like", "repost"]),
  uri: z.string(),
  cid: z.string(),
  recordUri: z.string().optional(),
});

export const deletePostSchema = z.object({
  uri: z.string(),
});

const deletePostKey = ["deletePost"];

export function useDeletedPostUris() {
  return new Set(
    useMutationState({
      filters: {
        mutationKey: deletePostKey,
        predicate: (mutation) => mutation.state.status !== "error",
      },
      select: (mutation) => String(mutation.state.variables),
    }),
  );
}

export const pinPostSchema = z.object({
  uri: z.string(),
  cid: z.string(),
  pinned: z.enum(["true", "false"]),
});

type Props = TimelinePost & { deleteRedirectTo?: "/" };

function useReaction(
  type: z.infer<typeof reactionSchema>["type"],
  {
    post,
    viewerUri,
    count = 0,
  }: { post: TimelinePost; viewerUri?: string; count?: number },
) {
  const { active, busy, toggle } = useRecordToggle("/api/reactions", {
    params: { type, uri: post.uri, cid: post.cid },
    viewerUri,
    refetchType: "none",
  });
  return {
    active,
    busy,
    toggle,
    count: count - Number(!!viewerUri) + Number(active),
  };
}

export const usePostReactions = (post: TimelinePost) => ({
  like: useReaction("like", {
    post,
    viewerUri: post.viewerLike,
    count: post.likeCount,
  }),
  repost: useReaction("repost", {
    post,
    viewerUri: post.viewerRepost,
    count: post.repostCount,
  }),
});

export function PostToolbarContainer(props: Props) {
  const { like, repost } = usePostReactions(props);
  const openCompose = useCompose();
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const deleter = useMutation({
    mutationKey: deletePostKey,
    mutationFn: (uri: string) =>
      fetchJson("/api/posts", {
        method: "DELETE",
        body: new URLSearchParams({ uri }),
      }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const pinner = useMutation({
    mutationFn: (pinned: boolean) =>
      fetchJson<{ pinned: boolean }>("/api/pinned-post", {
        method: "POST",
        body: new URLSearchParams({
          uri: props.uri,
          cid: props.cid,
          pinned: String(pinned),
        }),
      }).catch(() => ({ pinned: !pinned })),
    onSuccess: () => void queryClient.invalidateQueries(),
  });
  const pinned = pinner.isPending
    ? pinner.variables
    : (pinner.data?.pinned ?? !!props.viewerPinned);
  const replyCount = Math.max(
    props.replyCount ?? 0,
    useMinReplyCount(props.uri),
  );
  const { host, rkey } = new AtUri(props.uri);
  const blueskyUrl = `https://bsky.app/profile/${
    props.authorHandle === "handle.invalid" ? host : props.authorHandle
  }/post/${rkey}`;
  return (
    <PostToolbar
      replyCount={replyCount}
      repostCount={repost.count}
      likeCount={like.count}
      liked={like.active}
      reposted={repost.active}
      likeBusy={like.busy}
      repostBusy={repost.busy}
      onLike={like.toggle}
      onRepost={repost.toggle}
      deleteBusy={deleter.isPending}
      onDelete={
        me && new AtUri(props.uri).host === me.did
          ? () => {
              deleter.mutate(props.uri);
              if (props.deleteRedirectTo) void navigate(props.deleteRedirectTo);
            }
          : undefined
      }
      pinned={pinned}
      pinBusy={pinner.isPending}
      onPin={
        me && new AtUri(props.uri).host === me.did
          ? () => pinner.mutate(!pinned)
          : undefined
      }
      onCopyLink={() =>
        void navigator.clipboard.writeText(
          `${location.origin}/${props.authorHandle}/post/${rkey}`,
        )
      }
      blueskyUrl={blueskyUrl}
      onCopyBlueskyLink={() => void navigator.clipboard.writeText(blueskyUrl)}
      onReply={() =>
        openCompose({ type: "reply", post: { ...props, replyCount } })
      }
      onQuote={() => openCompose({ type: "quote", post: props })}
    />
  );
}
