import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import {
  alice,
  bob,
  type Data,
  infinite,
  queryClient,
} from "@/.storybook/query-client";
import type { loader as listLoader } from "@/app/routes/api.list.$handle.$rkey";
import type { loader as membersLoader } from "@/app/routes/api.list-members";
import type { loader as postsLoader } from "@/app/routes/api.list-posts";

import { ListPage } from "./list-page";

const listUri = "at://did:plc:alice/app.bsky.graph.list/1";

const pending = (queryKey: string[]) => {
  queryClient.removeQueries({ queryKey });
  queryClient
    .query({ queryKey, queryFn: () => new Promise<never>(() => {}) })
    .catch(() => {});
};

const meta = {
  beforeEach: () => {
    queryClient.setQueryData<Data<typeof listLoader>>(
      ["list", alice.handle, "1"],
      {
        list: {
          uri: listUri,
          rkey: "1",
          creatorDid: alice.did,
          name: "友達",
          description: "よく話す人たち",
        },
        isSelf: true,
      },
    );
    queryClient.setQueryData(
      ["list-posts", listUri],
      infinite<typeof postsLoader>({
        posts: [
          {
            uri: "at://did:plc:bob/app.bsky.feed.post/1",
            cid: "bafyreia",
            authorHandle: bob.handle,
            authorDisplayName: bob.displayName,
            text: "こんにちは！",
            createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          },
        ],
      }),
    );
    queryClient.setQueryData(
      ["list-members", listUri],
      infinite<typeof membersLoader>({
        members: [
          {
            ...bob,
            listItemUri: "at://did:plc:alice/app.bsky.graph.listitem/1",
          },
        ],
      }),
    );
  },
  component: ListPage,
  args: { handle: "alice.bsky.social", rkey: "1" },
  parameters: {
    path: "/alice.bsky.social/lists/1",
    layout: "fullscreen",
  },
} satisfies Meta<typeof ListPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  beforeEach: () => pending(["list", alice.handle, "1"]),
};

export const TabLoading: Story = {
  name: "list-s12: 詳細のタブを切り替えると、ヘッダーとタブはそのままで、一覧の場所だけを読み込み終えるまでスケルトンにする",
  beforeEach: () => pending(["list-members", listUri]),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("tab", { name: "メンバー" }));

    await expect(
      canvas.getByRole("status", { name: "読み込み中" }),
    ).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "友達" })).toBeVisible();
    await expect(canvas.getByRole("tab", { name: "メンバー" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};
