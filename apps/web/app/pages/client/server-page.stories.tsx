import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { alice, bob, type Data, queryClient } from "@/.storybook/query-client";
import type { loader as followedLoader } from "@/app/routes/api.followed-accounts";
import type { loader as serverMembersLoader } from "@/app/routes/api.server-members";

import { ServerPage } from "./server-page";

const meta = {
  component: ServerPage,
  parameters: {
    path: "/server",
    layout: "fullscreen",
  },
} satisfies Meta<typeof ServerPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MemberDetails: Story = {
  name: "server-s3: 「メンバー」タブでは、メンバーを自己紹介つきで一覧表示する",
  beforeEach: () => {
    queryClient.setQueryData<Data<typeof serverMembersLoader>>(
      ["clientServerMembers", ""],
      {
        serverMembers: [
          { ...alice, isAdmin: false, description: "Blueskyを使っています" },
        ],
      },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(within(canvasElement).getByRole("main"));
    await expect(canvas.getByText("Alice")).toBeVisible();
    await expect(
      canvas.getByText("@alice.bsky.social", { ignore: "dialog *" }),
    ).toBeVisible();
    await expect(canvas.getByText("Blueskyを使っています")).toBeVisible();
  },
};

export const OperatorBadge: Story = {
  name: "server-s4: 管理者には「運営者」ラベルを表示する",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("運営者", { selector: "li *" }),
    ).toBeVisible();
  },
};

export const FollowerCount: Story = {
  name: "server-s6: 「誰かがフォロー」タブでは、フォローしているメンバーの数を「n人からフォロー」と表示する",
  beforeEach: () => {
    queryClient.setQueryData<Data<typeof followedLoader>>(
      ["followedAccounts", ""],
      {
        accounts: [{ ...bob, memberFollowersCount: 3 }],
      },
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "誰かがフォロー" }));
    await expect(canvas.getByText("3人からフォロー")).toBeVisible();
  },
};

export const AccountsLoading: Story = {
  beforeEach: () => {
    for (const key of ["clientServerMembers", "followedAccounts"]) {
      queryClient.removeQueries({ queryKey: [key] });
      void queryClient
        .query({
          queryKey: [key, ""],
          queryFn: () => new Promise<never>(() => {}),
        })
        .catch(() => {});
    }
  },
};

export const NoSearchResult: Story = {
  name: "server-s8: 絞り込みに一致するアカウントがないときは「アカウントが見つかりません」と表示する",
  parameters: { path: "/server?q=zzzzzz" },
  beforeEach: () => {
    queryClient.setQueryData<Data<typeof serverMembersLoader>>(
      ["clientServerMembers", "zzzzzz"],
      { serverMembers: [] },
    );
    queryClient.setQueryData<Data<typeof followedLoader>>(
      ["followedAccounts", "zzzzzz"],
      { accounts: [] },
    );
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("アカウントが見つかりません"),
    ).toBeVisible();
  },
};

export const ServerInfoLoading: Story = {
  name: "server-s9: 運営者とサーバーDIDは、読み込み中にスケルトンを表示する",
  beforeEach: () => {
    queryClient.removeQueries({ queryKey: ["server"] });
    void queryClient
      .query({
        queryKey: ["server"],
        queryFn: () => new Promise<never>(() => {}),
      })
      .catch(() => {});
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("status", { name: "運営者を読み込み中" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("status", { name: "サーバーDIDを読み込み中" }),
    ).toBeVisible();
  },
};

export const Heading: Story = {
  name: "server-s12: 見出しに「サーバー情報」を表示する",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("heading", { name: "サーバー情報" }),
    ).toBeVisible();
  },
};

export const AboutDialogOpen: Story = {
  name: "server-s11: 「Subscopeについて」を押すと、Subscopeの説明をダイアログで開く",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Subscopeについて" }),
    );
    await expect(canvas.getByRole("dialog")).toBeVisible();
  },
};
