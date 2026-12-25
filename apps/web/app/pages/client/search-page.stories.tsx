import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { alice, type Data, queryClient } from "@/.storybook/query-client";
import TimelineFeedStories from "@/app/features/timeline/timeline-feed.stories";
import type { loader as searchLoader } from "@/app/routes/api.search";

import { SearchPage } from "./search-page";

const search = ({
  tab,
  q,
  result = {},
}: {
  tab: "accounts" | "posts";
  q: string;
  result?: Partial<Data<typeof searchLoader>>;
}) =>
  queryClient.setQueryData<Data<typeof searchLoader>>(["search", tab, q], {
    accounts: [],
    posts: [],
    ...result,
  });

const pendingSearch = (tab: "accounts" | "posts", q: string) => {
  queryClient.removeQueries({ queryKey: ["search", tab, q] });
  queryClient
    .query({
      queryKey: ["search", tab, q],
      queryFn: () => new Promise<never>(() => {}),
    })
    .catch(() => {});
};

const meta = {
  beforeEach: () => {
    localStorage.removeItem("search-history");
    search({
      tab: "accounts",
      q: "alice",
      result: {
        accounts: [{ ...alice, description: "Blueskyを使っています。" }],
      },
    });
    search({ tab: "accounts", q: "nobody" });
    search({
      tab: "posts",
      q: "alice",
      result: { posts: TimelineFeedStories.args.posts },
    });
    search({ tab: "posts", q: "nobody" });
  },
  component: SearchPage,
  parameters: {
    path: "/search?q=alice",
    layout: "fullscreen",
  },
} satisfies Meta<typeof SearchPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NotFound: Story = {
  name: "search-s3: 一致する投稿がないときは「投稿が見つかりません」と表示する",
  parameters: { path: "/search?q=nobody" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("投稿が見つかりません"),
    ).toBeVisible();
  },
};

export const Accounts: Story = {
  args: { defaultTab: "accounts" },
};

export const AccountsNotFound: Story = {
  name: "search-s1: 一致するアカウントがないときは「ユーザーが見つかりません」と表示する",
  args: { defaultTab: "accounts" },
  parameters: { path: "/search?q=nobody" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("ユーザーが見つかりません"),
    ).toBeVisible();
  },
};

export const Empty: Story = {
  name: "search-s7: 検索語がないときは、探せる対象（追跡アカウントと投稿）の説明を出す",
  parameters: { path: "/search" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "このサーバーに保存されているアカウントと投稿を検索できます",
        { exact: false },
      ),
    ).toBeVisible();
  },
};

export const FromUrl: Story = {
  name: "search-s2: URLに検索語があると、それを検索欄に入れて投稿タブの結果を表示する",
  parameters: { path: "/search?q=alice" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("searchbox", { name: "検索語" })).toHaveValue(
      "alice",
    );
    await expect(canvas.getAllByRole("article").length).toBeGreaterThan(0);
  },
};

export const Submitting: Story = {
  name: "submitting-s1: ボタンやスイッチは、送信や切り替えが終わるまでスピナーを出して無効にする",
  beforeEach: () => pendingSearch("posts", "alice"),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "検索" });

    await expect(button).toBeDisabled();
    await expect(button.querySelector(".animate-spin")).not.toBeNull();
  },
};

export const Loading: Story = {
  beforeEach: () => pendingSearch("posts", "alice"),
};

const seedHistory = (words: string[]) => () => {
  localStorage.setItem("search-history", JSON.stringify(words));
  for (const word of words) {
    search({ tab: "posts", q: word });
  }
};

const openHistory = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole("searchbox", { name: "検索語" }));
  return canvas.findByRole("list", { name: "検索履歴" });
};

export const HistoryList: Story = {
  name: "searchHistory-s1: 検索欄にフォーカスして何も入力していないとき、検索した語を新しい順に最大10件表示する",
  parameters: { path: "/search?q=word5" },
  beforeEach: seedHistory(
    Array.from({ length: 11 }, (_, i) => `word${11 - i}`),
  ),
  play: async ({ canvasElement }) => {
    const history = await openHistory(canvasElement);

    const items = within(history).getAllByRole("listitem");
    await expect(items).toHaveLength(10);
    await expect(items[0]).toHaveTextContent("word5");
    await expect(items[1]).toHaveTextContent("word11");
    await expect(
      within(history).queryByRole("link", { name: "word1" }),
    ).toBeNull();
  },
};

export const HistorySelect: Story = {
  name: "searchHistory-s2: 履歴の語を選ぶと、その語で検索する",
  parameters: { path: "/search" },
  beforeEach: seedHistory(["bar", "foo"]),
  play: async ({ canvasElement }) => {
    const history = await openHistory(canvasElement);

    await userEvent.click(within(history).getByRole("link", { name: "foo" }));

    await expect(
      within(canvasElement).getByRole("searchbox", { name: "検索語" }),
    ).toHaveValue("foo");
  },
};

export const HistoryRemove: Story = {
  name: "searchHistory-s3: 履歴の語は1件ずつ、または「履歴を全て削除」でまとめて削除できる",
  parameters: { path: "/search" },
  beforeEach: seedHistory(["bar", "foo"]),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const history = await openHistory(canvasElement);

    await userEvent.click(
      within(history).getByRole("button", { name: "fooを削除" }),
    );
    await expect(history).not.toHaveTextContent("foo");
    await expect(history).toHaveTextContent("bar");

    await userEvent.click(
      canvas.getByRole("button", { name: "履歴を全て削除" }),
    );
    await expect(canvas.queryByRole("list", { name: "検索履歴" })).toBeNull();
  },
};

export const HistoryClosesOnSearch: Story = {
  name: "search-s11: 検索を実行すると、検索履歴を閉じる",
  parameters: { path: "/search" },
  beforeEach: seedHistory(["bar", "foo", "baz"]),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openHistory(canvasElement);

    await userEvent.type(
      canvas.getByRole("searchbox", { name: "検索語" }),
      "baz{Enter}",
    );

    await expect(canvas.queryByRole("list", { name: "検索履歴" })).toBeNull();
  },
};

export const FocusOnOpen: Story = {
  name: "search-s12: 検索語なしで開くと、検索欄にフォーカスする",
  parameters: { path: "/search" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("searchbox", { name: "検索語" }),
    ).toHaveFocus();
  },
};

export const SuggestionsLoading: Story = {
  name: "layout-s17: 検索画面の検索欄の候補を読み込む間は、候補の場所にスピナーを表示する",
  parameters: { path: "/search" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole("searchbox", { name: "検索語" }),
      "ali",
    );
    await expect(
      canvas.getByRole("status", { name: "候補を読み込み中" }),
    ).toBeVisible();
  },
};

export const DrawerOpen: Story = {
  name: "layout-s24: モバイルでは、戻るボタンのない画面の左上にある自分のアイコンから、ドロワーを開ける",
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole("button", { name: "メニューを開く" }),
    );

    await expect(
      canvas.getByRole("dialog", { name: "メニュー" }),
    ).toBeVisible();
  },
};
