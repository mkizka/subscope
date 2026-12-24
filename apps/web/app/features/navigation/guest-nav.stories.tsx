import type { Meta, StoryObj } from "@storybook/react-vite";

import { GuestNav } from "./guest-nav";

const meta = {
  component: GuestNav,
  args: { placement: "side" },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="h-dvh text-on-frame">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GuestNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Side: Story = {};

export const Header: Story = {
  args: { placement: "header" },
};

export const Bottom: Story = {
  args: { placement: "bottom" },
};
