import { asDatetimeString } from "@atproto/syntax";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import {
  bob,
  indexedAt as nowIndexedAt,
  infinite,
  queryClient,
} from "@/.storybook/query-client";
import type { PushSettingState } from "@/app/lib/push-setting";
import type { loader as notificationsLoader } from "@/app/routes/api.notifications";

import { NotificationsPage } from "./notifications-page";

const pushSetting = (state: PushSettingState) => () => {
  queryClient.setQueryData(["pushSetting"], state);
};

const meta = {
  beforeEach: () => {
    pushSetting("unavailable")();
    const indexedAt = asDatetimeString(new Date().toISOString());
    queryClient.setQueryData(
      ["notifications"],
      infinite<typeof notificationsLoader>({
        notifications: [
          {
            uri: "at://did:plc:bob/app.bsky.feed.like/1",
            cid: "bafylike",
            author: bob,
            reason: "like",
            reasonSubject: "at://did:plc:alice/app.bsky.feed.post/1",
            record: {},
            isRead: false,
            indexedAt,
          },
          {
            uri: "at://did:plc:bob/app.bsky.feed.post/2",
            cid: "bafyreply",
            author: bob,
            reason: "reply",
            record: { text: "いいですね！" },
            isRead: false,
            indexedAt,
          },
          {
            uri: "at://did:plc:bob/app.bsky.graph.follow/1",
            cid: "bafyfollow",
            author: bob,
            reason: "follow",
            record: {},
            isRead: true,
            indexedAt,
          },
        ],
        cursor: undefined,
        subjectTexts: {
          "at://did:plc:alice/app.bsky.feed.post/1": "こんにちは！",
        },
      }),
    );
  },
  component: NotificationsPage,
  parameters: {
    path: "/notifications",
    layout: "fullscreen",
  },
} satisfies Meta<typeof NotificationsPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  beforeEach: () => {
    queryClient.setQueryData(
      ["notifications"],
      infinite<typeof notificationsLoader>({
        notifications: [],
        cursor: undefined,
        subjectTexts: {},
      }),
    );
  },
};

export const UnreadBadge: Story = {
  name: "notification-s1: モバイルでは、下のタブの通知に未読数を表示する",
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    const tab = within(canvasElement).getByRole("navigation", {
      name: "タブバー",
    });
    await expect(
      within(within(tab).getByRole("link", { name: "通知" })).getByText("2"),
    ).toBeVisible();
  },
};

const avatarUrl =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

export const WithoutDisplayName: Story = {
  name: "notification-s8: 表示名がないか空の相手の通知には、ハンドルを1回だけ表示する",
  beforeEach: () => {
    queryClient.setQueryData(
      ["notifications"],
      infinite<typeof notificationsLoader>({
        notifications: [undefined, ""].map((displayName, i) => ({
          uri: `at://did:plc:bob/app.bsky.graph.follow/${i}`,
          cid: "bafyfollow",
          author: { did: bob.did, handle: bob.handle, displayName },
          reason: "follow",
          record: {},
          isRead: true,
          indexedAt: nowIndexedAt,
        })),
        cursor: undefined,
        subjectTexts: {},
      }),
    );
  },
  play: async ({ canvasElement }) => {
    const items = within(
      within(canvasElement).getByRole("region", { name: "通知" }),
    ).getAllByRole("listitem");
    await expect(items).toHaveLength(2);
    for (const item of items) {
      await expect(
        within(item).getByText(/bob\.bsky\.social/),
      ).toHaveTextContent(/^bob\.bsky\.social$/);
    }
  },
};

export const IconAndAvatar: Story = {
  name: "notification-s2: 通知に、種類を表す色付きのアイコンと相手のアバターを表示する",
  beforeEach: () => {
    queryClient.setQueryData(
      ["notifications"],
      infinite<typeof notificationsLoader>({
        notifications: [
          {
            uri: "at://did:plc:bob/app.bsky.graph.follow/1",
            cid: "bafyfollow",
            author: { ...bob, avatar: avatarUrl },
            reason: "follow",
            record: {},
            isRead: true,
            indexedAt: nowIndexedAt,
          },
        ],
        cursor: undefined,
        subjectTexts: {},
      }),
    );
  },
  play: async ({ canvasElement }) => {
    const item = within(
      within(canvasElement).getByRole("region", { name: "通知" }),
    ).getByRole("listitem");
    await expect(
      within(item).getByRole("img", { name: "フォロー" }),
    ).toBeVisible();
    await expect(item.querySelector(`img[src="${avatarUrl}"]`)).not.toBeNull();
  },
};

export const SensitiveAvatar: Story = {
  name: "notification-s7: porn・sexual・nudity・graphic-mediaのラベルが付いた相手は、アバターを出さない",
  beforeEach: () => {
    queryClient.setQueryData(
      ["notifications"],
      infinite<typeof notificationsLoader>({
        notifications: [
          {
            uri: "at://did:plc:bob/app.bsky.graph.follow/1",
            cid: "bafyfollow",
            author: {
              ...bob,
              avatar: avatarUrl,
              labels: [
                {
                  src: "did:plc:labeler",
                  uri: "did:plc:bob",
                  val: "porn",
                  cts: nowIndexedAt,
                },
              ],
            },
            reason: "follow",
            record: {},
            isRead: true,
            indexedAt: nowIndexedAt,
          },
        ],
        cursor: undefined,
        subjectTexts: {},
      }),
    );
  },
  play: async ({ canvasElement }) => {
    const item = within(
      within(canvasElement).getByRole("region", { name: "通知" }),
    ).getByRole("listitem");
    await expect(
      item.querySelector('[data-testid="avatar-fallback"]'),
    ).toBeVisible();
    await expect(item.querySelector(`img[src="${avatarUrl}"]`)).toBeNull();
  },
};

export const OpenNotification: Story = {
  name: "notification-s5: 通知を押すと、対象の投稿（フォローの通知は相手のプロフィール）を開く",
  play: async ({ canvasElement }) => {
    const links = within(
      within(canvasElement).getByRole("region", { name: "通知" }),
    ).getAllByRole("link", { name: "通知を開く" });
    await expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/did:plc:alice/post/1",
      "/did:plc:bob/post/2",
      "/bob.bsky.social",
    ]);
  },
};

export const OpenProfile: Story = {
  name: "notification-s6: 通知の相手のアバターと名前を押すと、相手のプロフィールを開く",
  play: async ({ canvasElement }) => {
    const links = within(
      within(canvasElement).getByRole("region", { name: "通知" }),
    ).getAllByRole("link", { name: "Bob" });
    await expect(links.map((link) => link.getAttribute("href"))).toEqual(
      Array(6).fill("/bob.bsky.social"),
    );
  },
};

export const PushPromptOff: Story = {
  name: "pushSetting-s8: 受け取らない設定のときは、通知一覧の上に「オンにする」ボタン付きの案内を表示する",
  beforeEach: pushSetting("off"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("プッシュ通知を受け取る")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "オンにする" }),
    ).toBeVisible();
  },
};

export const PushPromptHidden: Story = {
  name: "pushSetting-s12: 通知一覧の上の案内は、受け取る設定・ブロック中・非対応・読み込み中・VAPID鍵なしのときは表示しない",
  beforeEach: pushSetting("off"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("プッシュ通知を受け取る")).toBeVisible();

    for (const state of [
      "on",
      "denied",
      "unsupported",
      "unavailable",
    ] as const) {
      pushSetting(state)();
      await waitFor(() =>
        expect(canvas.queryByText("プッシュ通知を受け取る")).toBeNull(),
      );
    }

    pushSetting("off")();
    await expect(
      await canvas.findByText("プッシュ通知を受け取る"),
    ).toBeVisible();
  },
};

export const SettingsLink: Story = {
  name: "pushSetting-s9: 通知ページの見出しの右端に、設定ページを開く「通知の設定」ボタンを表示する",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "通知の設定" }),
    ).toHaveAttribute("href", "/settings");
  },
};

let release: () => void = () => {};

export const Loading: Story = {
  name: "notification-s3: 「通知はまだありません」は、読み込みが終わって0件のときだけ表示する",
  beforeEach: () => {
    queryClient.clear();
    const gate = new Promise<void>((resolve) => (release = resolve));
    void queryClient.infiniteQuery({
      queryKey: ["notifications"],
      queryFn: async () => {
        await gate;
        return { notifications: [], cursor: undefined, subjectTexts: {} };
      },
      initialPageParam: undefined,
      getNextPageParam: () => undefined,
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("status", { name: "読み込み中" }),
    ).toBeVisible();
    await expect(canvas.queryByText("通知はまだありません")).toBeNull();

    release();

    await expect(await canvas.findByText("通知はまだありません")).toBeVisible();
  },
};

export const LoadingSkeleton: Story = {
  name: "notification-s4: 読み込み中は、通知の形のスケルトンを6行表示する",
  beforeEach: () => {
    queryClient.clear();
    void queryClient.infiniteQuery({
      queryKey: ["notifications"],
      queryFn: () => new Promise<never>(() => {}),
      initialPageParam: undefined,
      getNextPageParam: () => undefined,
    });
  },
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getByRole("status", {
      name: "読み込み中",
    });
    await expect(rows.querySelectorAll(":scope > div")).toHaveLength(6);
  },
};
