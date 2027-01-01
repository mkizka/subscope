import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { RegisterPage } from "./register-page";

const meta = {
  component: RegisterPage,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    policy: { mode: "inviteCode" },
  },
} satisfies Meta<typeof RegisterPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Full: Story = {
  args: {
    policy: { mode: "memberLimit", maxMembers: 10, availableSlots: 0 },
  },
};

export const Open: Story = {
  args: {
    policy: { mode: "open" },
  },
};

export const FullLogout: Story = {
  name: "login-s12: 定員に達して登録できないときは、ログアウトのボタンを出す",
  args: {
    policy: { mode: "memberLimit", maxMembers: 10, availableSlots: 0 },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "ログアウト" }),
    ).toBeVisible();
  },
};

export const InviteCodeSteps: Story = {
  name: "login-s3: 招待コードの入力を求めるときは「ログイン」「サーバー登録」の2段階の手順を出し、今が「サーバー登録」の段階であることを示す",
  play: async ({ canvasElement }) => {
    const steps = within(canvasElement).getByRole("list", { name: "手順" });
    const items = within(steps).getAllByRole("listitem");
    await expect(items.map((item) => item.textContent)).toEqual([
      "ログイン",
      "サーバー登録",
    ]);
    await expect(
      steps.querySelector('[aria-current="step"]'),
    ).toHaveTextContent("サーバー登録");
  },
};

export const InviteCodeLogout: Story = {
  name: "login-s19: 招待コードの入力を求めるときは、ログアウトのボタンを出す",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "ログアウト" }),
    ).toBeVisible();
  },
};

export const WithoutInviteCode: Story = {
  name: "login-s24: 招待コードが不要なサーバーのサーバー登録画面には、招待コードの入力欄を出さない",
  args: {
    policy: { mode: "open" },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByLabelText("招待コード")).toBeNull();
    await expect(
      canvas.getByRole("button", { name: "登録する" }),
    ).toBeVisible();
  },
};
