import type { Meta, StoryObj } from "@storybook/react-vite";

import { AppLayout } from "./app-layout";

const meta = {
  component: AppLayout,
  args: {
    children: <p className="p-4">コンテンツ</p>,
  },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof AppLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Guest: Story = {
  args: { guest: true },
};
