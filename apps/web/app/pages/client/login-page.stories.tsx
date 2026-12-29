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

export const Setup: Story = {
  args: {
    step: "setup",
  },
};

export const LoginFailed: Story = {
  args: {
    loginError:
      "ログインできませんでした。ハンドルを確認して、もう一度お試しください",
  },
};

export const InviteCode: Story = {
  args: {
    step: "inviteCode",
  },
};

export const Full: Story = {
  args: {
    step: "full",
  },
};

export const Terms: Story = {
  args: {
    termsUrl: "https://example.com/terms",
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

export const SetupWithoutReadonly: Story = {
  name: "login-s22: 管理者がまだいないサーバーでは、「閲覧のみで使う」を出さない",
  args: {
    step: "setup",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByLabelText(/閲覧のみで使う/),
    ).toBeNull();
  },
};

export const Description: Story = {
  name: "login-s2: 招待コード制のサーバーのログイン画面には、登録していない人はログイン後に招待コードの入力が必要なことを出す",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "このサーバーは招待制です。初めてログインする場合は招待コードが必要です",
      ),
    ).toBeVisible();
  },
};

export const InviteCodeSteps: Story = {
  name: "login-s3: 招待コードの入力を求めるときは「ログイン」「サーバー登録」の2段階の手順を出し、今が「サーバー登録」の段階であることを示す",
  args: {
    step: "inviteCode",
  },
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

export const ServiceButtons: Story = {
  name: "login-s10: ログインのボタンの下に「または以下でログイン」と出し、Blueskyと@passportのアイコン付きのボタンを並べる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("または以下でログイン")).toBeVisible();
    const bluesky = canvas.getByRole("link", { name: "Bluesky" });
    await expect(bluesky).toHaveAttribute("href", "/login/bluesky");
    await expect(bluesky.querySelector("svg")).toBeInTheDocument();
    const atPassport = canvas.getByRole("link", { name: "@passport" });
    await expect(atPassport).toHaveAttribute("href", "/login/atpassport");
    await expect(atPassport.querySelector("svg")).toBeInTheDocument();
  },
};

export const AboutDialog: Story = {
  name: "login-s11: 説明の下の「くわしく」を押すと、「Subscopeとは」のモーダルを開く",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "くわしく" }));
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

export const MemberLimit: Story = {
  args: {
    policy: memberLimit,
  },
};

export const MemberLimitFull: Story = {
  args: {
    policy: full,
  },
};

export const Open: Story = {
  args: {
    policy: { mode: "open" },
  },
};

export const AvailableSlots: Story = {
  name: "login-s13: 最大人数制のサーバーのログイン画面には、あと何人登録できるかを出す",
  args: {
    policy: memberLimit,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/このサーバーは人数を制限しています/),
    ).toHaveTextContent(
      "このサーバーは人数を制限しています。あと3人まで登録できます",
    );
  },
};

export const FullNotice: Story = {
  name: "login-s14: 最大人数に達したサーバーのログイン画面には、新規登録を受け付けていないことを出す",
  args: {
    policy: full,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(
        "このサーバーは人数を制限しています。定員に達したため、新規登録は出来ません",
      ),
    ).toBeVisible();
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

export const ReadonlyButtons: Story = {
  name: "login-s21: 「閲覧のみで使う」を選ぶと、ログインのボタンと「または以下でログイン」の文字を閲覧のみと分かるものに変える",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText(/閲覧のみで使う/));
    await expect(
      canvas.getByRole("button", { name: "ログイン（閲覧のみ）" }),
    ).toBeVisible();
    await expect(
      canvas.getByText("または以下でログイン（閲覧のみ）"),
    ).toBeVisible();
  },
};

export const TermsLink: Story = {
  name: "login-s23: 規約のURLを設定したサーバーのログイン画面には、利用規約・プライバシーポリシーを新しいタブで開くリンクを出す",
  args: {
    termsUrl: "https://example.com/terms",
  },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", {
      name: "利用規約・プライバシーポリシー",
    });
    await expect(link).toHaveAttribute("href", "https://example.com/terms");
    await expect(link).toHaveAttribute("target", "_blank");
  },
};
