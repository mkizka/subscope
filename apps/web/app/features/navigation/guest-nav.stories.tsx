import type { Meta, StoryObj } from "@storybook/react-vite";

import { GuestNav } from "./guest-nav";

const meta = {
  component: GuestNav,
  args: { placement: "side" },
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
