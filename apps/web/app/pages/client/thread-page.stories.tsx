import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";

import { alice, type Data, queryClient } from "@/.storybook/query-client";
import type { loader as meLoader } from "@/app/routes/api.me";
import type { loader as threadLoader } from "@/app/routes/api.thread";

import { ThreadPage } from "./thread-page";

const meta = {
  beforeEach: () => {
    const post = (uri: string, text: string) => ({
      uri,
      cid: "bafyexample",
      authorDisplayName: "Alice",
      authorHandle: alice.handle,
      text,
      createdAt: new Date().toISOString(),
    });
    queryClient.setQueryData<Data<typeof threadLoader>>(
      ["thread", alice.handle, "selected"],
      {
        ancestors: [
          post("at://did:plc:alice/app.bsky.feed.post/1", "親投稿です"),
        ],
        post: {
          ...post("at://did:plc:alice/app.bsky.feed.post/2", "選んだ投稿です"),
          replyCount: 1,
          repostCount: 1,
          quoteCount: 2,
          likeCount: 8,
        },
        replies: [
          [
            post("at://did:plc:alice/app.bsky.feed.post/3", "返信です"),
            post("at://did:plc:alice/app.bsky.feed.post/4", "返信への返信です"),
          ],
        ],
      },
    );
  },
  component: ThreadPage,
  parameters: {
    path: "/alice.bsky.social/post/selected",
    layout: "fullscreen",
  },
  args: {
    handle: "alice.bsky.social",
    rkey: "selected",
  },
} satisfies Meta<typeof ThreadPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoReplies: Story = {
  beforeEach: () => {
    queryClient.setQueryData<Data<typeof threadLoader>>(
      ["thread", alice.handle, "selected"],
      {
        ancestors: [],
        post: {
          uri: "at://did:plc:alice/app.bsky.feed.post/2",
          cid: "bafyexample",
          authorDisplayName: alice.displayName,
          authorHandle: alice.handle,
          text: "選んだ投稿です",
          createdAt: new Date().toISOString(),
          replyCount: 0,
          repostCount: 0,
          likeCount: 0,
        },
        replies: [],
      },
    );
  },
};

export const FocusedPost: Story = {
  name: "thread-s1: 選んだ投稿は本文を大きくし、投稿日時と返信・リポスト・引用・いいねの件数を表示する",
  play: async ({ canvasElement }) => {
    const focused = within(canvasElement).getByRole("article", {
      name: "選んだ投稿",
    });

    await expect(within(focused).getByText("選んだ投稿です")).toHaveStyle({
      fontSize: "20px",
    });
    await expect(focused.querySelector("time")).toHaveTextContent(
      /\d{4}\/\d{2}\/\d{2} \d{1,2}:\d{2}/,
    );
    await expect(focused).toHaveTextContent(
      /1 返信\s*1 リポスト\s*2 引用\s*8 いいね/,
    );
  },
};

export const Toolbars: Story = {
  name: "thread-s2: スレッドの投稿にも投稿のツールバーを表示する",
  play: async ({ canvasElement }) => {
    const articles = within(canvasElement).getAllByRole("article");

    await expect(articles).toHaveLength(4);
    for (const article of articles) {
      await expect(
        within(article).getByRole("button", { name: "いいね" }),
      ).toBeVisible();
    }
  },
};

export const ReactToFocusedPost: Story = {
  name: "thread-s4: 選んだ投稿をいいね・リポストすると、件数の表示もすぐに変える",
  beforeEach: () => {
    const spy = spyOn(window, "fetch").mockReturnValue(new Promise(() => {}));
    return () => spy.mockRestore();
  },
  play: async ({ canvasElement }) => {
    const focused = within(canvasElement).getByRole("article", {
      name: "選んだ投稿",
    });

    await userEvent.click(
      within(focused).getByRole("button", { name: "いいね" }),
    );

    await waitFor(() =>
      expect(
        within(focused).getByRole("link", { name: "9 いいね" }),
      ).toBeVisible(),
    );
  },
};

export const ReplyPromptWithoutWritePermission: Story = {
  name: "thread-s5: 閲覧のみでログインした人が「返信を書く」を押すと、書き込みの許可を求めるダイアログを出す",
  beforeEach: () => {
    queryClient.setQueryData<NonNullable<Data<typeof meLoader>>>(["me"], {
      did: alice.did,
      avatarUrl: undefined,
      handle: alice.handle,
      isAdmin: false,
      canWrite: false,
      accountUrl: null,
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "返信を書く" }));

    await expect(
      canvas.getByRole("dialog", { name: "書き込みの許可が必要です" }),
    ).toBeVisible();
  },
};

export const Loading: Story = {
  beforeEach: () => {
    queryClient.removeQueries({ queryKey: ["thread", alice.handle] });
    queryClient
      .query({
        queryKey: ["thread", alice.handle, "selected"],
        queryFn: () => new Promise<never>(() => {}),
      })
      .catch(() => {});
  },
};

export const HeaderStaysOnAncestorsLoaded: Story = {
  name: "thread-s3: モバイルで親投稿を読み込んで表示位置がずれても、見出しは隠さない",
  globals: { viewport: { value: "mobile1" } },
  beforeEach: () => {
    const key = ["thread", alice.handle, "selected"];
    const thread = queryClient.getQueryData<Data<typeof threadLoader>>(key);
    queryClient.setQueryData(
      ["pressed-post", alice.handle, "selected"],
      thread?.post,
    );
    queryClient.removeQueries({ queryKey: key });
    queryClient
      .query({
        queryKey: key,
        queryFn: () =>
          new Promise((resolve) => setTimeout(() => resolve(thread), 500)),
      })
      .catch(() => {});
  },
  play: async ({ canvasElement }) => {
    canvasElement
      .querySelector("main")
      ?.style.setProperty("min-height", "3000px");
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("親投稿です")).toBeNull();

    await canvas.findByText("親投稿です");

    await waitFor(() => expect(window.scrollY).toBeGreaterThan(8));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(canvasElement.querySelector("header")?.dataset.visible).toBe(
      "true",
    );
  },
};

export const QuotedFeed: Story = {
  name: "quote-s9: スレッドで選んだ投稿のフィードジェネレーターの引用も同じ枠で表示する",
  beforeEach: () => {
    queryClient.setQueryData<Data<typeof threadLoader>>(
      ["thread", alice.handle, "selected"],
      {
        ancestors: [],
        post: {
          uri: "at://did:plc:alice/app.bsky.feed.post/2",
          cid: "bafyexample",
          authorDisplayName: alice.displayName,
          authorHandle: alice.handle,
          text: "選んだ投稿です",
          createdAt: new Date().toISOString(),
          quotedFeed: {
            displayName: "フィード名",
            creatorHandle: alice.handle,
            description: "フィードの説明",
            url: "https://bsky.app/profile/did:plc:alice/feed/example",
          },
        },
        replies: [],
      },
    );
  },
  play: async ({ canvasElement }) => {
    const quote = within(canvasElement).getByRole("blockquote");
    await expect(quote).toHaveTextContent("フィード名");
    await expect(quote).toHaveTextContent("@alice.bsky.social");
    await expect(quote).toHaveTextContent("フィードの説明");
  },
};
