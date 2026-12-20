import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";

import { MobileHeader } from "./mobile-header";

const meta = {
  component: MobileHeader,
  args: {
    displayName: "Alice",
    handle: "alice.bsky.social",
    profileId: "alice.bsky.social",
  },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof MobileHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Admin: Story = {
  args: {
    isAdmin: true,
  },
};

export const MenuOpen: Story = {
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "メニューを開く" }),
    );
  },
};
