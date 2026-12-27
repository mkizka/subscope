import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { LoginPage } from "./login-page";

const meta = {
  component: LoginPage,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    step: "login",
  },
} satisfies Meta<typeof LoginPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Login: Story = {
  args: {
    defaultTab: "login",
  },
};

export const OpenLogin: Story = {
  args: {
    defaultTab: "login",
    policy: { mode: "open" },
  },
};

export const Setup: Story = {
  args: {
    step: "setup",
  },
};

export const LoginFailed: Story = {
  args: {
    defaultTab: "login",
    loginError:
      "ログインできませんでした。ハンドルを確認して、もう一度お試しください",
  },
};

export const InviteCode: Story = {
  args: {
    step: "inviteCode",
  },
};

export const Confirm: Story = {
  args: {
    step: "confirm",
    handle: "example.bsky.social",
    policy: { mode: "open" },
  },
};

export const Full: Story = {
  args: {
    step: "full",
  },
};

export const FullLogout: Story = {
  name: "login-s12: 定員に達して登録できないときは、ログアウトのボタンを出す",
  args: {
    step: "full",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "ログアウト" }),
    ).toBeVisible();
  },
};

export const SetupNotice: Story = {
  name: "login-s1: 管理者がまだいないサーバーでは、最初にログインしたアカウントが管理者になることをログイン画面に出す",
  args: {
    step: "setup",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "最初にログインしたアカウントがこのサーバーの管理者になります",
      ),
    ).toBeVisible();
  },
};

export const Description: Story = {
  name: "login-s2: 招待コード制のサーバーのログイン画面には、テスト中であることと招待コードで新規登録できることを出す",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "ただいまテスト中！招待コードで新規登録してください",
      ),
    ).toBeVisible();
  },
};

export const InviteCodeSteps: Story = {
  name: "login-s3: 招待コードの入力を求めるときは「ログイン」「招待コード」の2段階の手順を出し、今が「招待コード」の段階であることを示す",
  args: {
    step: "inviteCode",
  },
  play: async ({ canvasElement }) => {
    const steps = within(canvasElement).getByRole("list", { name: "手順" });
    const items = within(steps).getAllByRole("listitem");
    await expect(items.map((item) => item.textContent)).toEqual([
      "ログイン",
      "招待コード",
    ]);
    await expect(
      steps.querySelector('[aria-current="step"]'),
    ).toHaveTextContent("招待コード");
  },
};

export const MemberNotice: Story = {
  name: "login-s5: 招待コード制のサーバーの「ログイン」タブには、登録していないアカウントはログイン後に招待コードの入力が必要なことを出す",
  args: {
    defaultTab: "login",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "このサーバーに登録していないアカウントは、ログイン後に招待コードの入力が必要です",
      ),
    ).toBeVisible();
  },
};

export const InviteCodeError: Story = {
  args: {
    step: "inviteCode",
    inviteCodeError: "招待コードが無効または期限切れです",
  },
};

export const Tabs: Story = {
  name: "login-s7: 管理者がいるサーバーのログイン画面には「新規登録」「ログイン」のタブを出し、最初は「新規登録」を選ぶ",
  play: async ({ canvasElement }) => {
    const tabs = within(canvasElement).getAllByRole("tab");
    await expect(tabs.map((tab) => tab.textContent)).toEqual([
      "新規登録",
      "ログイン",
    ]);
    await expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  },
};

export const RegisterFields: Story = {
  name: "login-s8: 招待コード制では、「新規登録」タブにハンドルと招待コードの入力欄を出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText("ハンドル")).toBeVisible();
    await expect(canvas.getByLabelText("招待コード")).toBeVisible();
  },
};

export const SetupWithoutTabs: Story = {
  name: "login-s9: 管理者がまだいないサーバーのログイン画面には、タブを出さない",
  args: {
    step: "setup",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("tab"),
    ).not.toBeInTheDocument();
  },
};

export const PassportButton: Story = {
  name: "login-s10: 「ログイン」タブには@passportのアイコン付きの「@passportでログイン」ボタンを出す",
  args: {
    defaultTab: "login",
  },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", {
      name: "@passportでログイン",
    });
    await expect(link).toHaveAttribute("href", "/login/atpassport");
    await expect(link.querySelector("svg")).toBeInTheDocument();
  },
};

export const AboutDialog: Story = {
  name: "login-s11: 説明の下の「Subscopeについて」を押すと、「Subscopeとは」のモーダルを開く",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Subscopeについて" }),
    );
    await expect(
      canvas.getByRole("dialog", { name: "Subscopeとは" }),
    ).toBeVisible();
  },
};

const memberLimit = {
  mode: "memberLimit",
  maxMembers: 10,
  availableSlots: 3,
} as const;
const full = {
  mode: "memberLimit",
  maxMembers: 10,
  availableSlots: 0,
} as const;

export const MemberLimitRegister: Story = {
  args: {
    policy: memberLimit,
  },
};

export const FullRegister: Story = {
  args: {
    policy: full,
  },
};

export const OpenRegister: Story = {
  args: {
    policy: { mode: "open" },
  },
};

export const AvailableSlots: Story = {
  name: "login-s13: 最大人数制では、「新規登録」タブにあと何人登録できるかを出す",
  args: {
    policy: memberLimit,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("あと3人登録できます（定員10人）"),
    ).toBeVisible();
  },
};

export const FullNotice: Story = {
  name: "login-s14: 最大人数に達したサーバーでは、「新規登録」タブに新規登録を受け付けていないことを出す",
  args: {
    policy: full,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(
        "定員（10人）に達したため、新規登録を受け付けていません",
      ),
    ).toBeVisible();
  },
};

export const FullRegisterFields: Story = {
  name: "login-s15: 最大人数に達したサーバーでは、「新規登録」タブにハンドルの入力欄を出さない",
  args: {
    policy: full,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByLabelText("ハンドル")).not.toBeInTheDocument();
  },
};

export const NoInviteCodeField: Story = {
  name: "login-s16: 招待コード制でなければ、「新規登録」タブに招待コードの入力欄を出さない",
  args: {
    policy: { mode: "open" },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText("ハンドル")).toBeVisible();
    await expect(canvas.queryByLabelText("招待コード")).not.toBeInTheDocument();
  },
};

export const RegisterButtons: Story = {
  name: "login-s17: 招待コード制でなければ、「新規登録」タブに「新規登録」「@passportで新規登録」のボタンを出す",
  args: {
    policy: { mode: "open" },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "新規登録" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "@passportで新規登録" }),
    ).toHaveAttribute("href", "/login/atpassport?register=on");
  },
};

export const ReadonlyDescription: Story = {
  name: "login-s18: 「閲覧のみ」の説明は、「新規登録」タブだけに出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const description =
      "書き込みを禁止して安全に試せます。後から許可もできます";
    await expect(canvas.getByText(description)).toBeVisible();
    await userEvent.click(canvas.getByRole("tab", { name: "ログイン" }));
    await expect(canvas.getByLabelText("閲覧のみでログイン")).toBeVisible();
    await expect(canvas.queryByText(description)).not.toBeInTheDocument();
  },
};

export const InviteCodeLogout: Story = {
  name: "login-s19: 招待コードの入力を求めるときは、ログアウトのボタンを出す",
  args: {
    step: "inviteCode",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "ログアウト" }),
    ).toBeVisible();
  },
};

export const ConfirmButtons: Story = {
  name: "login-s20: 登録するかを確認するときは、ログイン中のハンドルと、「登録する」「ログアウト」のボタンを出す",
  args: {
    step: "confirm",
    handle: "example.bsky.social",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/@example\.bsky\.social/)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "登録する" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "ログアウト" }),
    ).toBeVisible();
  },
};
