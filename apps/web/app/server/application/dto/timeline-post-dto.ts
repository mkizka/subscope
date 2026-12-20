export type TextLinkDto = {
  byteStart: number;
  byteEnd: number;
  uri?: string;
  did?: string;
  tag?: string;
};

export type TimelinePostDto = {
  uri: string;
  cid: string;
  viewerLike?: string;
  viewerRepost?: string;
  viewerPinned?: boolean;
  replyRoot?: { uri: string; cid: string };
  replyParentUri?: string;
  authorAvatar?: string;
  authorLabels?: string[];
  authorDisplayName?: string;
  authorHandle: string;
  text?: string;
  links?: TextLinkDto[];
  replyCount?: number;
  repostCount?: number;
  likeCount?: number;
  quoteCount?: number;
  createdAt?: string;
  images?: {
    thumb: string;
    fullsize: string;
    alt: string;
    aspectRatio?: { width: number; height: number };
  }[];
  video?: {
    playlist: string;
    thumbnail?: string;
    alt?: string;
    aspectRatio?: { width: number; height: number };
  };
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
    links?: TextLinkDto[];
    images?: {
      thumb: string;
      fullsize: string;
      alt: string;
      aspectRatio?: { width: number; height: number };
    }[];
    video?: {
      playlist: string;
      thumbnail?: string;
      alt?: string;
      aspectRatio?: { width: number; height: number };
    };
    labels?: string[];
    threadPath?: string;
    external?: {
      uri: string;
      title: string;
      description: string;
      thumb?: string;
    };
  };
  quoteUnavailable?: "notFound" | "blocked" | "detached";
  quotedFeed?: {
    avatar?: string;
    displayName: string;
    creatorHandle: string;
    description?: string;
    url: string;
  };
  reasonRepost?: { byDisplayName?: string; byHandle: string };
  reasonPin?: boolean;
};
