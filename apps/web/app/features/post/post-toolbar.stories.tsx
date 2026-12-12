import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { PostToolbar } from "./post-toolbar";

const meta = {
  component: PostToolbar,
  args: {
    replyCount: 3,
    repostCount: 5,
    likeCount: 12,
    liked: false,
    reposted: false,
    onLike: fn(),
    onRepost: fn(),
    onReply: fn(),
    onQuote: fn(),
    onCopyLink: fn(),
    blueskyUrl: "https://bsky.app/profile/alice.bsky.social/post/1",
    onCopyBlueskyLink: fn(),
  },
} satisfies Meta<typeof PostToolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Pinnable: Story = {
  args: { onPin: fn() },
};

export const Pinned: Story = {
  args: { onPin: fn(), pinned: true },
};

export const Deletable: Story = {
  args: { onDelete: fn() },
};
