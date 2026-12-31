import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import {
  alice,
  bob,
  type Data,
  infinite,
  queryClient,
} from "@/.storybook/query-client";
import type { loader as profileLoader } from "@/app/routes/api.profile.$handle";
import type { loader as followListLoader } from "@/app/routes/api.profile.$handle.$kind";

import { FollowListPage } from "./follow-list-page";

const dave = {
  did: "did:plc:dave",
  handle: "dave.bsky.social",
  displayName: "Dave",
} as const;

const meta = {
  beforeEach: () => {
    for (const profile of [alice, dave]) {
      queryClient.setQueryData<Data<typeof profileLoader>>(
        ["profile", profile.handle],
        {
          profile: { ...profile, followsCount: 0, followersCount: 0 },
          isSelf: false,
        },
      );
    }
    queryClient.setQueryData(
      ["follow-list", alice.handle, "follows", "all"],
      infinite<typeof followListLoader>({
        accounts: [
          { ...bob, description: "Bobの自己紹介" },
          { did: "did:plc:carol", handle: "handle.invalid" },
        ],
      }),
    );
  },
  component: FollowListPage,
  args: { handle: "alice.bsky.social", kind: "follows" },
  parameters: {
    path: "/alice.bsky.social/follows",
    layout: "fullscreen",
  },
} satisfies Meta<typeof FollowListPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const emptyData = ({
  handle,
  kind,
  filter = "all",
}: {
  handle: string;
  kind: "follows" | "followers";
  filter?: string;
}) => {
  queryClient.setQueryData(
    ["follow-list", handle, kind, filter],
    infinite<typeof followListLoader>({
      accounts: [],
    }),
  );
};

const pending = (queryKey: string[]) => {
  queryClient.removeQueries({ queryKey });
  queryClient
    .query({ queryKey, queryFn: () => new Promise<never>(() => {}) })
    .catch(() => {});
};

export const Loading: Story = {
  beforeEach: () => {
    pending(["profile", alice.handle]);
    pending(["follow-list", alice.handle, "follows", "all"]);
  },
};

export const FollowersTabs: Story = {
  name: "followList-s3: フォロワー一覧に「すべて」「知り合い」「メンバー」のタブを出す",
  args: { kind: "followers" },
  parameters: { path: "/alice.bsky.social/followers" },
  beforeEach: () => {
    queryClient.setQueryData(
      ["follow-list", alice.handle, "followers", "all"],
      infinite<typeof followListLoader>({
        accounts: [bob],
      }),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("tab", { name: "すべて" })).toBeVisible();
    await expect(canvas.getByRole("tab", { name: "知り合い" })).toBeVisible();
    await expect(canvas.getByRole("tab", { name: "メンバー" })).toBeVisible();
  },
};

export const TabLoading: Story = {
  name: "followList-s8: タブを切り替えると、見出しとタブはそのままで、一覧の場所だけを読み込み終えるまでスケルトンにする",
  args: { kind: "followers" },
  parameters: { path: "/alice.bsky.social/followers" },
  beforeEach: () => {
    queryClient.setQueryData(
      ["follow-list", alice.handle, "followers", "all"],
      infinite<typeof followListLoader>({ accounts: [bob] }),
    );
    pending(["follow-list", alice.handle, "followers", "known"]);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("tab", { name: "知り合い" }));

    await expect(
      await canvas.findByRole("status", { name: "読み込み中" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("heading", { name: "Aliceのフォロワー" }),
    ).toBeVisible();
    await expect(canvas.getByRole("tab", { name: "知り合い" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};

export const FollowsEmpty: Story = {
  name: "followList-s4: フォローが0件のときは「フォローしているアカウントはありません」を出す",
  args: { handle: "dave.bsky.social" },
  beforeEach: () => emptyData({ handle: "dave.bsky.social", kind: "follows" }),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("フォローしているアカウントはありません"),
    ).toBeVisible();
  },
};

export const FollowersEmpty: Story = {
  name: "followList-s5: フォロワーが0件のときは「フォロワーはいません」を出す",
  args: { handle: "dave.bsky.social", kind: "followers" },
  beforeEach: () =>
    emptyData({ handle: "dave.bsky.social", kind: "followers" }),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("フォロワーはいません"),
    ).toBeVisible();
  },
};

export const KnownFollowers: Story = {
  args: { kind: "followers" },
  parameters: {
    path: "/alice.bsky.social/followers?filter=known",
  },
  beforeEach: () => {
    queryClient.setQueryData(
      ["follow-list", alice.handle, "followers", "known"],
      infinite<typeof followListLoader>({
        accounts: [{ ...bob, description: "Bobの自己紹介" }],
      }),
    );
  },
};

export const KnownFollowersEmpty: Story = {
  name: "followList-s6: 「知り合い」タブが0件のときは「知り合いのフォロワーはいません」を出す",
  args: { handle: "dave.bsky.social", kind: "followers" },
  parameters: {
    path: "/dave.bsky.social/followers?filter=known",
  },
  beforeEach: () =>
    emptyData({
      handle: "dave.bsky.social",
      kind: "followers",
      filter: "known",
    }),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("知り合いのフォロワーはいません"),
    ).toBeVisible();
  },
};

export const SensitiveAvatar: Story = {
  name: "followList-s7: porn・sexual・nudity・graphic-mediaのラベルが付いたアカウントは、一覧にアイコンを出さない",
  beforeEach: () => {
    queryClient.setQueryData(
      ["follow-list", alice.handle, "follows", "all"],
      infinite<typeof followListLoader>({
        accounts: [
          {
            ...bob,
            avatarUrl: "https://cdn.example.com/img/avatar/plain/bob.jpg",
            labels: ["porn"],
          },
        ],
      }),
    );
  },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: /Bob/ });
    await expect(
      link.querySelector('[data-testid="avatar-fallback"]'),
    ).toBeVisible();
  },
};
