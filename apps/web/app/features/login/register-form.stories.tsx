import type { Meta, StoryObj } from "@storybook/react-vite";

import { RegisterForm } from "./register-form";

const meta = {
  component: RegisterForm,
  args: {
    formProps: {},
    inviteCodeInputProps: {
      id: "inviteCode",
      name: "inviteCode",
    },
    loading: false,
  },
} satisfies Meta<typeof RegisterForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithError: Story = {
  args: {
    error: "招待コードが無効または期限切れです",
  },
};

export const WithoutInviteCode: Story = {
  args: {
    inviteCodeInputProps: undefined,
  },
};

export const WithoutInviteCodeError: Story = {
  args: {
    inviteCodeInputProps: undefined,
    error: "登録に失敗しました。もう一度お試しください",
  },
};

export const Loading: Story = {
  args: {
    loading: true,
  },
};
