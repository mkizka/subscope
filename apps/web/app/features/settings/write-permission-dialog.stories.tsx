import type { Meta, StoryObj } from "@storybook/react-vite";

import { WritePermissionDialog } from "./write-permission-dialog";

const meta = {
  component: WritePermissionDialog,
  args: {
    open: true,
    returnTo: "/",
    loading: false,
  },
} satisfies Meta<typeof WritePermissionDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1" } },
};

export const Loading: Story = {
  args: { loading: true },
};
