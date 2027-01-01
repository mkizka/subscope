import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { TimelineRefresh } from "./timeline-refresh";

const meta = {
  component: TimelineRefresh,
  args: {
    refreshing: false,
    hasNewPosts: false,
    onShowNewPosts: fn(),
  },
} satisfies Meta<typeof TimelineRefresh>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewPosts: Story = {
  args: { hasNewPosts: true },
};

export const Refreshing: Story = {
  args: { refreshing: true },
};
