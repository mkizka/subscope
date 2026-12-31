import type { Meta, StoryObj } from "@storybook/react-vite";

import { SideNav } from "./side-nav";

const meta = {
  component: SideNav,
  args: {
    serverDid: "did:web:subsco.me",
    profileId: "alice.bsky.social",
    handle: "alice.bsky.social",
  },
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <div className="text-on-frame">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SideNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Admin: Story = {
  args: {
    isAdmin: true,
  },
};
