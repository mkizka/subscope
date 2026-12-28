import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { ListDetail } from "./list-detail";

const meta = {
  component: ListDetail,
  args: {
    handle: "alice.bsky.social",
    uri: "at://did:plc:alice/app.bsky.graph.list/1",
    name: "友達",
    description: "よく話す人たち",
    tab: "posts",
    onTabChange: fn(),
    isSelf: true,
    onDelete: fn(),
    children: null,
  },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof ListDetail>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
