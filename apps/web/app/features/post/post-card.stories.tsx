import type { Meta, StoryObj } from "@storybook/react-vite";

import { PostCard } from "./post-card";

const meta = {
  component: PostCard,
} satisfies Meta<typeof PostCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    authorHandle: "alice.bsky.social",
    authorDisplayName: "Alice",
    text: "こんにちは！今日はいい天気ですね。",
    replyCount: 3,
    repostCount: 5,
    likeCount: 12,
    indexedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
};

export const WithRepost: Story = {
  args: {
    authorHandle: "bob.bsky.social",
    authorDisplayName: "Bob",
    text: "AT Protocolについての考察。分散型SNSの未来について。",
    replyCount: 1,
    repostCount: 10,
    likeCount: 25,
    indexedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    reasonRepost: {
      byDisplayName: "Alice",
      byHandle: "alice.bsky.social",
    },
  },
};

export const Pinned: Story = {
  args: {
    authorHandle: "alice.bsky.social",
    authorDisplayName: "Alice",
    text: "ピン留めされた投稿です。",
    replyCount: 0,
    repostCount: 0,
    likeCount: 0,
    indexedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    reasonPin: true,
  },
};

export const NoDisplayName: Story = {
  args: {
    authorHandle: "charlie.bsky.social",
    text: "displayNameが未設定のユーザーの投稿です。",
    replyCount: 0,
    repostCount: 0,
    likeCount: 1,
    indexedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
};

export const LongText: Story = {
  args: {
    authorHandle: "dave.bsky.social",
    authorDisplayName: "Dave",
    text: "これは非常に長いテキストの投稿です。AT Protocolは分散型のソーシャルネットワーキングプロトコルで、ユーザーが自身のデータを管理できることを目指しています。Blueskyはこのプロトコルを使用した最初のアプリケーションです。Subscopeは省ストレージを目指した互換AppViewの実装です。",
    replyCount: 7,
    repostCount: 15,
    likeCount: 42,
    indexedAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
};

export const WithQuote: Story = {
  args: {
    authorHandle: "erin.bsky.social",
    authorDisplayName: "Erin",
    text: "この投稿に同意です。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    quote: {
      authorAvatar:
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23d97757'/%3E%3C/svg%3E",
      authorHandle: "alice.bsky.social",
      authorDisplayName: "Alice",
      text: "Subscopeは省ストレージを目指した互換AppViewの実装です。",
    },
  },
};

export const WithUnavailableQuote: Story = {
  args: {
    authorHandle: "erin.bsky.social",
    authorDisplayName: "Erin",
    text: "この投稿に同意です。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    quoteUnavailable: "notFound",
  },
};

export const WithExternal: Story = {
  args: {
    authorHandle: "frank.bsky.social",
    authorDisplayName: "Frank",
    text: "Subscopeのリポジトリです。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    external: {
      uri: "https://github.com/mkizka/subscope",
      title: "mkizka/subscope",
      description: "省ストレージを目指したBluesky互換AppView",
    },
  },
};

const sampleImage = {
  thumb:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23d97757'/%3E%3C/svg%3E",
  fullsize:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23d97757'/%3E%3C/svg%3E",
  alt: "サンプル画像",
};

const externalWithThumb = {
  uri: "https://github.com/mkizka/subscope",
  title: "mkizka/subscope",
  description: "省ストレージを目指したBluesky互換AppView",
  thumb: sampleImage.thumb,
};

export const WithImages: Story = {
  args: {
    authorHandle: "grace.bsky.social",
    authorDisplayName: "Grace",
    text: "写真を載せました。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    images: [
      sampleImage,
      { ...sampleImage, thumb: sampleImage.thumb.replace("d97757", "6a9bcc") },
    ],
  },
};

export const WithExternalThumb: Story = {
  args: {
    authorHandle: "frank.bsky.social",
    authorDisplayName: "Frank",
    text: "Subscopeのリポジトリです。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    external: externalWithThumb,
  },
};

export const WithQuoteImagesAndExternal: Story = {
  args: {
    authorHandle: "erin.bsky.social",
    authorDisplayName: "Erin",
    text: "この投稿に同意です。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    quote: {
      authorHandle: "alice.bsky.social",
      authorDisplayName: "Alice",
      text: "画像とリンクつきの投稿です。",
      images: [sampleImage],
      external: externalWithThumb,
    },
  },
};

export const WithTweet: Story = {
  args: {
    authorHandle: "frank.bsky.social",
    authorDisplayName: "Frank",
    text: "最初のツイートです。",
    indexedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    external: {
      uri: "https://x.com/jack/status/20",
      title: "just setting up my twttr",
      description: "",
    },
  },
};
