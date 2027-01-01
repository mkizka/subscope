import { Client } from "@atproto/lex";
import { AtUri } from "@atproto/syntax";
import { view as externalView } from "@repo/client/app/bsky/embed/external";
import {
  view as galleryView,
  viewImage as galleryViewImage,
} from "@repo/client/app/bsky/embed/gallery";
import { view as imagesView } from "@repo/client/app/bsky/embed/images";
import {
  view as recordView,
  viewBlocked,
  viewDetached,
  viewNotFound,
  viewRecord,
} from "@repo/client/app/bsky/embed/record";
import { view as recordWithMediaView } from "@repo/client/app/bsky/embed/recordWithMedia";
import { view as videoView } from "@repo/client/app/bsky/embed/video";
import {
  type FeedViewPost,
  generatorView,
} from "@repo/client/app/bsky/feed/defs";
import getTimeline from "@repo/client/app/bsky/feed/getTimeline";
import postRecord from "@repo/client/app/bsky/feed/post";
import searchPostsV2 from "@repo/client/app/bsky/feed/searchPostsV2";
import { listView } from "@repo/client/app/bsky/graph/defs";
import { link, mention, tag } from "@repo/client/app/bsky/richtext/facet";
import getLocalTimeline from "@repo/client/me/subsco/server/getLocalTimeline";

import type {
  TextLinkDto,
  TimelinePostDto,
} from "@/app/server/application/dto/timeline-post-dto";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { ITimelineFetcher } from "@/app/server/application/interfaces/timeline-fetcher";
import type { Env } from "@/app/server/env";

export const timelineFetcherFactory = ({
  env,
  oauthClient,
}: {
  env: Pick<Env, "APPVIEW_URL">;
  oauthClient: IOAuthClient;
}): ITimelineFetcher => {
  const publicClient = new Client(env.APPVIEW_URL);
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("OAuth session not found");
    return agent;
  };
  return {
    async findPosts(did, { cursor, limit }) {
      const agent = await restore(did);
      const { feed, cursor: next } = await agent.call(getTimeline, {
        limit,
        cursor,
      });
      return {
        posts: feed.filter(isShownInFeed).map(toTimelinePost),
        cursor: next,
      };
    },
    async findLocalPosts(did, { cursor, limit }) {
      const agent = did ? await restore(did) : publicClient;
      const { feed, cursor: next } = await agent.call(getLocalTimeline, {
        limit,
        cursor,
      });
      return { posts: feed.map(toTimelinePost), cursor: next };
    },
    async searchPosts(did, { q, cursor }) {
      const agent = await restore(did);
      const { posts, cursor: next } = await agent.call(searchPostsV2, {
        query: q,
        excludeReplies: true,
        cursor,
      });
      return {
        posts: posts.map((post) => toTimelinePost({ post })),
        cursor: next,
      };
    },
  };
};

const maybeString = (value: unknown) =>
  typeof value === "string" ? value : undefined;

function toLinks(record: unknown): TextLinkDto[] | undefined {
  if (!postRecord.matches(record)) return undefined;
  return record.facets?.flatMap(({ index: { byteStart, byteEnd }, features }) =>
    features.flatMap((feature): TextLinkDto[] =>
      link.matches(feature)
        ? [{ byteStart, byteEnd, uri: feature.uri }]
        : mention.matches(feature)
          ? [{ byteStart, byteEnd, did: feature.did }]
          : tag.matches(feature)
            ? [{ byteStart, byteEnd, tag: feature.tag }]
            : [],
    ),
  );
}

export function isShownInFeed({ post, reason }: FeedViewPost) {
  if (reason || !postRecord.matches(post.record) || !post.record.reply) {
    return true;
  }
  const { root, parent } = post.record.reply;
  return [root, parent].every(
    (ref) => new AtUri(ref.uri).host === post.author.did,
  );
}

function mediaOf(embed: unknown) {
  return recordWithMediaView.matches(embed) ? embed.media : embed;
}

function toVideo(media: unknown) {
  return videoView.matches(media) ? media : undefined;
}

function toImages(media: unknown) {
  return imagesView.matches(media)
    ? media.images
    : galleryView.matches(media)
      ? media.items
          .filter((item) => galleryViewImage.matches(item))
          .map(({ thumbnail, fullsize, alt, aspectRatio }) => ({
            thumb: thumbnail,
            fullsize,
            alt,
            aspectRatio,
          }))
      : undefined;
}

function toQuotedLink(quoted: unknown) {
  if (!listView.matches(quoted) && !viewNotFound.matches(quoted)) {
    return undefined;
  }
  const { host, collection, rkey } = new AtUri(quoted.uri);
  const description = "Blueskyで見る";
  if (collection === "app.bsky.graph.list") {
    return {
      uri: `https://bsky.app/profile/${host}/lists/${rkey}`,
      title: listView.matches(quoted) ? `リスト「${quoted.name}」` : "リスト",
      description,
    };
  }
  if (collection === "app.bsky.graph.starterpack") {
    return {
      uri: `https://bsky.app/starter-pack/${host}/${rkey}`,
      title: "スターターパック",
      description,
    };
  }
  return undefined;
}

export function toTimelinePost({
  post,
  reason,
}: FeedViewPost): TimelinePostDto {
  const media = mediaOf(post.embed);
  const quoted = recordWithMediaView.matches(post.embed)
    ? post.embed.record.record
    : recordView.matches(post.embed)
      ? post.embed.record
      : undefined;
  const quotedMedia = viewRecord.matches(quoted)
    ? mediaOf(quoted.embeds?.[0])
    : undefined;
  const quotedLink = toQuotedLink(quoted);
  return {
    uri: post.uri,
    cid: post.cid,
    viewerLike: post.viewer?.like,
    viewerRepost: post.viewer?.repost,
    viewerPinned: post.viewer?.pinned,
    replyRoot: postRecord.matches(post.record)
      ? post.record.reply?.root
      : undefined,
    replyParentUri: postRecord.matches(post.record)
      ? post.record.reply?.parent.uri
      : undefined,
    authorAvatar: post.author.avatar,
    authorLabels: post.author.labels?.map(({ val }) => val),
    authorDisplayName: post.author.displayName,
    authorHandle: post.author.handle,
    text: maybeString(post.record.text),
    links: toLinks(post.record),
    replyCount: post.replyCount,
    repostCount: post.repostCount,
    likeCount: post.likeCount,
    quoteCount: post.quoteCount,
    images: toImages(media),
    video: toVideo(media),
    labels: post.labels?.map(({ val }) => val),
    external: externalView.matches(media) ? media.external : quotedLink,
    quote: viewRecord.matches(quoted)
      ? {
          authorAvatar: quoted.author.avatar,
          authorLabels: quoted.author.labels?.map(({ val }) => val),
          authorDisplayName: quoted.author.displayName,
          authorHandle: quoted.author.handle,
          text: maybeString(quoted.value.text),
          links: toLinks(quoted.value),
          images: toImages(quotedMedia),
          video: toVideo(quotedMedia),
          labels: quoted.labels?.map(({ val }) => val),
          external: externalView.matches(quotedMedia)
            ? quotedMedia.external
            : undefined,
          threadPath: `/${quoted.author.handle}/post/${new AtUri(quoted.uri).rkey}`,
        }
      : undefined,
    quoteUnavailable: quotedLink
      ? undefined
      : viewNotFound.matches(quoted)
        ? "notFound"
        : viewBlocked.matches(quoted)
          ? "blocked"
          : viewDetached.matches(quoted)
            ? "detached"
            : undefined,
    quotedFeed: generatorView.matches(quoted)
      ? {
          avatar: quoted.avatar,
          displayName: quoted.displayName,
          creatorHandle: quoted.creator.handle,
          description: quoted.description,
          url: `https://bsky.app/profile/${quoted.creator.did}/feed/${new AtUri(quoted.uri).rkey}`,
        }
      : undefined,
    indexedAt: post.indexedAt,
    reasonRepost:
      reason && "by" in reason
        ? { byDisplayName: reason.by.displayName, byHandle: reason.by.handle }
        : undefined,
    reasonPin: reason?.$type === "app.bsky.feed.defs#reasonPin" || undefined,
  };
}
