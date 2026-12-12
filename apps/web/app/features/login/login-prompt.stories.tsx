import type { Meta, StoryObj } from "@storybook/react-vite";

import { LoginPrompt } from "./login-prompt";

const meta = {
  component: LoginPrompt,
  args: {
    children: <a href="/alice.test/post/1">投稿</a>,
  },
} satisfies Meta<typeof LoginPrompt>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
