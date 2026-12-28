import type { Meta, StoryObj } from "@storybook/react-vite";

import { InfiniteScrollTrigger } from "./infinite-scroll-trigger";

const meta = {
  component: InfiniteScrollTrigger,
  args: { onIntersect: () => {} },
} satisfies Meta<typeof InfiniteScrollTrigger>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Failed: Story = {
  args: { failed: true },
};
