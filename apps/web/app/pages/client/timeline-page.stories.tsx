import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  expect,
  fireEvent,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test";

import {
  alice,
  bob,
  type Data,
  infinite,
  queryClient,
} from "@/.storybook/query-client";
import type { TextLink } from "@/app/features/post/rich-text";
import { postKey } from "@/app/features/timeline/timeline-feed";
import TimelineFeedStories from "@/app/features/timeline/timeline-feed.stories";
import type { loader as backfillStatusLoader } from "@/app/routes/api.backfill-status";
import type { loader as meLoader } from "@/app/routes/api.me";
import type { loader as timelineLoader } from "@/app/routes/api.timeline";

import { TimelinePage } from "./timeline-page";

const meta = {
  beforeEach: () => {
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({
        posts: TimelineFeedStories.args.posts,
      }),
    );
  },
  component: TimelinePage,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof TimelinePage>;

export default meta;
type Story = StoryObj<typeof meta>;

type TimelinePost = Data<typeof timelineLoader>["posts"][number];

const setPost = (external: NonNullable<TimelinePost["external"]>) =>
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({
      posts: [
        {
          uri: "at://did:plc:example1/app.bsky.feed.post/1",
          cid: "bafyexample1",
          authorHandle: "alice.bsky.social",
          authorDisplayName: "Alice",
          text: "リンク付きの投稿",
          replyCount: 0,
          repostCount: 0,
          likeCount: 0,
          indexedAt: new Date().toISOString(),
          external,
        },
      ],
    }),
  );

const tweet = {
  uri: "https://x.com/jack/status/20",
  title: "ツイート",
  description: "ツイートの説明",
};

export const LinkCard: Story = {
  name: "linkCard-s1: サムネイル・タイトル・説明を表示し、選ぶとリンク先を新しいタブで開く",
  beforeEach: () => {
    setPost({
      uri: "https://example.com/link-card",
      title: "リンクカードのタイトル",
      description: "リンクカードの説明",
      thumb:
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23d97757'/%3E%3C/svg%3E",
    });
  },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole("link", {
      name: /リンクカードのタイトル/,
    });
    await expect(card).toHaveTextContent("リンクカードの説明");
    await expect(card).toHaveAttribute("href", "https://example.com/link-card");
    await expect(card).toHaveAttribute("target", "_blank");
    await waitFor(() =>
      expect(card.querySelector("img")?.naturalWidth).toBeGreaterThan(0),
    );
  },
};

export const TweetEmbed: Story = {
  name: "linkCard-s2: x.com・twitter.comのツイートは、リンクカードの代わりに埋め込む",
  beforeEach: () => {
    setPost(tweet);
  },
  play: async ({ canvasElement }) => {
    const embed = canvasElement.querySelector("[data-tweet-id]");
    await expect(embed).toHaveAttribute("data-tweet-id", "20");
    await expect(
      within(canvasElement).queryByRole("link", { name: /ツイートの説明/ }),
    ).toBeNull();
    await waitFor(() =>
      expect(
        document.querySelector("script[src$='/widgets.js']"),
      ).not.toBeNull(),
    );
  },
};

export const TweetEmbedClick: Story = {
  name: "linkCard-s3: 埋め込んだツイートの中の操作は、投稿の詳細への遷移より優先する",
  beforeEach: () => {
    setPost(tweet);
  },
  play: async ({ canvasElement }) => {
    const embed = canvasElement.querySelector("[data-tweet-id]");
    if (!(embed instanceof HTMLElement)) throw new Error("embed not found");
    const content = document.createElement("div");
    content.style.height = "40px";
    embed.append(content);
    const rect = embed.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + 5, rect.top + 5);
    await expect(embed.contains(hit)).toBe(true);
  },
};

export const Default: Story = {};

export const NewPosts: Story = {
  beforeEach: () => {
    const [first] = TimelineFeedStories.args.posts;
    if (!first) throw new Error("post not found");
    queryClient.setQueryData(["timeline-latest", postKey(first)], {
      posts: [
        { ...first, uri: "at://did:plc:example1/app.bsky.feed.post/new" },
      ],
    });
  },
};

export const Empty: Story = {
  beforeEach: () => {
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({ posts: [] }),
    );
  },
};

const setEmpty = () => {
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({ posts: [] }),
  );
  queryClient.setQueryData(
    ["local-timeline"],
    infinite<typeof timelineLoader>({ posts: [] }),
  );
};

export const EmptyGuide: Story = {
  name: "timeline-s14: フォロー中に投稿が無いときは、フォロー先の投稿は参加した後のものから表示されることを伝える",
  beforeEach: setEmpty,
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "フォロー中の人の投稿は、このサーバーに参加した後のものから表示されます",
      ),
    ).toBeVisible();
  },
};

export const EmptyShowLocal: Story = {
  name: "timeline-s15: フォロー中に投稿が無いときは、「ローカル」タブへ切り替えるボタンを出す",
  beforeEach: setEmpty,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "ローカルを見る" }),
    );
    await expect(canvas.getByRole("tab", { name: "ローカル" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};

export const LongText: Story = {
  beforeEach: () => {
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({
        posts: [
          {
            uri: "at://did:plc:long/app.bsky.feed.post/1",
            cid: "bafylong",
            authorHandle:
              "very-long-handle-for-wrapping-check.example.bsky.social",
            authorDisplayName: "とても長い表示名".repeat(8),
            text: "長い文章です。".repeat(40) + "x".repeat(120),
            replyCount: 0,
            repostCount: 0,
            likeCount: 0,
            indexedAt: new Date().toISOString(),
          },
        ],
      }),
    );
  },
};

const svg = (color: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%23${color}'/%3E%3C/svg%3E`;

const viewerPost = (alts: string[]) => ({
  uri: "at://did:plc:alice/app.bsky.feed.post/images",
  cid: "bafyimages",
  authorHandle: "alice.bsky.social",
  authorDisplayName: "Alice",
  text: "画像つきの投稿",
  replyCount: 0,
  repostCount: 0,
  likeCount: 0,
  indexedAt: new Date().toISOString(),
  images: alts.map((alt, i) => ({
    thumb: svg(`d9775${i}`),
    fullsize: svg(`d9775${i}`),
    alt,
  })),
});

const withImages =
  (alts: string[]): Story["beforeEach"] =>
  () => {
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({ posts: [viewerPost(alts)] }),
    );
  };

const openViewer = async (canvasElement: HTMLElement, alt: string) => {
  await userEvent.click(
    await within(canvasElement).findByRole("button", { name: alt }),
  );
  return within(await screen.findByRole("dialog", { name: "画像の拡大表示" }));
};

export const ImageViewerOpen: Story = {
  name: "imageViewer-s1: 投稿画像を選ぶと、スレッドを開かずに拡大して表示する",
  beforeEach: withImages(["画像"]),
  play: async ({ canvasElement }) => {
    const viewer = await openViewer(canvasElement, "画像");

    await expect(viewer.getByRole("img")).toHaveAttribute("src", svg("d97750"));
  },
};

export const ImageViewerNavigate: Story = {
  name: "imageViewer-s2: 複数の画像は、前後に切り替えられる",
  beforeEach: withImages(["画像1", "画像2"]),
  play: async ({ canvasElement }) => {
    const viewer = await openViewer(canvasElement, "画像1");

    await userEvent.click(viewer.getByRole("button", { name: "次の画像" }));
    await waitFor(() =>
      expect(viewer.getByRole("img", { name: "画像2" })).toBeInTheDocument(),
    );
    await userEvent.click(viewer.getByRole("button", { name: "前の画像" }));
    await waitFor(() =>
      expect(viewer.getByRole("img", { name: "画像1" })).toBeInTheDocument(),
    );
  },
};

export const ImageViewerAlt: Story = {
  name: "imageViewer-s3: 画像の下にALTを表示する",
  beforeEach: withImages(["ALTの文章"]),
  play: async ({ canvasElement }) => {
    const viewer = await openViewer(canvasElement, "ALTの文章");

    await waitFor(() => expect(viewer.getByText("ALTの文章")).toBeVisible());
  },
};

export const ImageViewerClose: Story = {
  name: "imageViewer-s4: 閉じるボタンかEscキーで閉じる",
  beforeEach: withImages(["画像"]),
  play: async ({ canvasElement }) => {
    const viewer = await openViewer(canvasElement, "画像");
    const dialog = () =>
      screen.queryByRole("dialog", { name: "画像の拡大表示" });

    await userEvent.click(viewer.getByRole("button", { name: "画像を閉じる" }));
    await waitFor(() => expect(dialog()).toBeNull());
    await openViewer(canvasElement, "画像");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).toBeNull());
  },
};

export const ImageViewerSwipe: Story = {
  name: "imageViewer-s5: 複数の画像は、横スワイプで前後に切り替えられる",
  beforeEach: withImages(["画像1", "画像2"]),
  play: async ({ canvasElement }) => {
    const viewer = await openViewer(canvasElement, "画像1");
    const target = viewer.getByRole("img", { name: "画像1" });
    const swipe = async (dx: number) => {
      const init = {
        pointerId: 1,
        pointerType: "touch",
        isPrimary: true,
        bubbles: true,
      };
      await fireEvent.pointerDown(target, {
        ...init,
        clientX: 300,
        clientY: 200,
        buttons: 1,
      });
      await fireEvent.pointerMove(target, {
        ...init,
        clientX: 300 + dx / 2,
        clientY: 200,
        buttons: 1,
      });
      await fireEvent.pointerMove(target, {
        ...init,
        clientX: 300 + dx,
        clientY: 200,
        buttons: 1,
      });
      await fireEvent.pointerUp(target, {
        ...init,
        clientX: 300 + dx,
        clientY: 200,
      });
    };

    await swipe(-200);
    await waitFor(() =>
      expect(viewer.getByRole("img", { name: "画像2" })).toBeInTheDocument(),
    );
    await swipe(200);
    await waitFor(() =>
      expect(viewer.getByRole("img", { name: "画像1" })).toBeInTheDocument(),
    );
  },
};

export const ImageViewerZoom: Story = {
  name: "imageViewer-s6: ピンチ操作か拡大ボタンでさらにズームできる",
  beforeEach: withImages(["画像"]),
  play: async ({ canvasElement }) => {
    const viewer = await openViewer(canvasElement, "画像");
    const image = viewer.getByRole("img");
    const before = image.getBoundingClientRect().width;

    await userEvent.click(viewer.getByRole("button", { name: "拡大" }));
    await waitFor(() =>
      expect(image.getBoundingClientRect().width).toBeGreaterThan(before),
    );
  },
};

export const Local: Story = {
  args: { defaultLocal: true },
  beforeEach: () => {
    queryClient.setQueryData(
      ["local-timeline"],
      infinite<typeof timelineLoader>({
        posts: TimelineFeedStories.args.posts,
      }),
    );
  },
};

export const TabSwitchShowsStart: Story = {
  name: "localTimeline-s1: 「フォロー中」「ローカル」のタブを切り替えると、投稿を先頭から表示する",
  beforeEach: Local.beforeEach,
  play: async ({ canvasElement }) => {
    canvasElement
      .querySelector("main")
      ?.style.setProperty("min-height", "3000px");
    window.scrollTo(0, 1000);
    await waitFor(() => expect(window.scrollY).toBe(1000));

    await userEvent.click(
      within(canvasElement).getByRole("tab", { name: "ローカル" }),
    );

    await waitFor(() => expect(window.scrollY).toBe(0));
  },
};

export const Guest: Story = {
  args: { guest: true },
  beforeEach: Local.beforeEach,
};

const toolbarPosts = [
  {
    uri: `at://${alice.did}/app.bsky.feed.post/1`,
    cid: "bafyalice",
    authorHandle: alice.handle,
    text: "自分の投稿",
    replyCount: 0,
    repostCount: 0,
    likeCount: 1,
    viewerLike: `at://${alice.did}/app.bsky.feed.like/1`,
    indexedAt: new Date().toISOString(),
  },
  {
    uri: `at://${bob.did}/app.bsky.feed.post/1`,
    cid: "bafybob",
    authorHandle: bob.handle,
    text: "他人の投稿",
    replyCount: 0,
    repostCount: 0,
    likeCount: 0,
    indexedAt: new Date().toISOString(),
  },
];

const withToolbarPosts = () => {
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({ posts: toolbarPosts }),
  );
};

const article = (root: HTMLElement, text: string) => {
  const found = within(root)
    .getAllByRole("article")
    .find((el) => el.textContent.includes(text));
  if (!found) throw new Error(`article not found: ${text}`);
  return within(found);
};

export const DeleteOnlyOwnPost: Story = {
  name: "postToolbar-s1: 「…」メニューの削除は自分の投稿にだけ表示する",
  beforeEach: withToolbarPosts,
  play: async ({ canvasElement }) => {
    const mine = article(canvasElement, "自分の投稿");
    const others = article(canvasElement, "他人の投稿");

    await userEvent.click(mine.getByRole("button", { name: "投稿のメニュー" }));
    await expect(mine.getByRole("button", { name: "削除" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      others.getByRole("button", { name: "投稿のメニュー" }),
    );
    await expect(others.queryByRole("button", { name: "削除" })).toBeNull();
  },
};

export const WritePermission: Story = {
  name: "writePermission-s1: 閲覧のみでログインした人が書き込みの操作をすると、許可を求めるダイアログを出す",
  globals: { viewport: { value: "mobile1" } },
  beforeEach: () => {
    withToolbarPosts();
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
    const others = article(canvasElement, "他人の投稿");
    const like = others.getByRole("button", { name: "いいね" });

    for (const operation of [
      others.getByRole("button", { name: "返信" }),
      others.getByRole("button", { name: "リポスト" }),
      like,
      canvas.getByRole("link", { name: "新規投稿" }),
    ]) {
      await userEvent.click(operation);
      const dialog = canvas.getByRole("dialog", {
        name: "書き込みの許可が必要です",
      });
      await expect(dialog).toBeVisible();
      await expect(
        within(dialog).getByRole("button", { name: "許可する" }),
      ).toBeEnabled();
      await userEvent.click(
        within(dialog).getByRole("button", { name: "キャンセル" }),
      );
      await expect(dialog).not.toBeVisible();
    }
    await expect(like).toHaveAttribute("aria-pressed", "false");
  },
};

const openMobileMenu = async (canvasElement: HTMLElement) => {
  const others = article(canvasElement, "他人の投稿");
  await userEvent.click(others.getByRole("button", { name: "投稿のメニュー" }));
  const popover = others
    .getByRole("link", { name: "Blueskyで見る" })
    .closest<HTMLElement>("[popover]");
  const sheet = popover?.firstElementChild;
  if (!popover || !sheet) throw new Error("menu not found");
  await waitFor(() =>
    expect(sheet.getBoundingClientRect().bottom).toBe(window.innerHeight),
  );
  return { popover, sheet };
};

export const MobileMenu: Story = {
  name: "menu-s1: モバイルでは、メニューを画面の下端に横幅いっぱいで出す",
  globals: { viewport: { value: "mobile1" } },
  beforeEach: withToolbarPosts,
  play: async ({ canvasElement }) => {
    const { sheet } = await openMobileMenu(canvasElement);

    await expect(sheet.getBoundingClientRect().width).toBe(
      document.body.getBoundingClientRect().width,
    );
  },
};

export const MobileMenuSwipe: Story = {
  name: "menu-s2: モバイルでは、メニューを下にスワイプすると閉じる",
  globals: { viewport: { value: "mobile1" } },
  beforeEach: withToolbarPosts,
  play: async ({ canvasElement }) => {
    const { popover, sheet } = await openMobileMenu(canvasElement);
    const swipe = async (distance: number) => {
      const at = (clientY: number) => [
        new Touch({ identifier: 0, target: sheet, clientY }),
      ];
      await fireEvent.touchStart(sheet, { touches: at(0) });
      await fireEvent.touchMove(sheet, { changedTouches: at(distance) });
      await fireEvent.touchEnd(sheet, { changedTouches: at(distance) });
    };

    await swipe(20);
    await expect(popover.matches(":popover-open")).toBe(true);

    await swipe(120);
    await expect(popover.matches(":popover-open")).toBe(false);
  },
};

export const MobileMenuOutside: Story = {
  name: "menu-s3: モバイルでは、メニューの外側を押すと閉じる",
  globals: { viewport: { value: "mobile1" } },
  beforeEach: withToolbarPosts,
  play: async ({ canvasElement }) => {
    const { popover } = await openMobileMenu(canvasElement);

    await userEvent.click(popover);

    await expect(popover.matches(":popover-open")).toBe(false);
  },
};

export const ViewOnBluesky: Story = {
  name: "postToolbar-s3: 「Blueskyで見る」で、公式のBlueskyのWebで投稿を新しいタブで開く",
  beforeEach: withToolbarPosts,
  play: async ({ canvasElement }) => {
    const others = article(canvasElement, "他人の投稿");

    await userEvent.click(
      others.getByRole("button", { name: "投稿のメニュー" }),
    );
    const link = others.getByRole("link", { name: "Blueskyで見る" });
    await expect(link).toHaveAttribute(
      "href",
      `https://bsky.app/profile/${bob.handle}/post/1`,
    );
    await expect(link).toHaveAttribute("target", "_blank");
  },
};

export const LikedHeartFilled: Story = {
  name: "postToolbar-s2: いいね済みの投稿は、いいねボタンのハートを塗りつぶす",
  beforeEach: withToolbarPosts,
  play: async ({ canvasElement }) => {
    const heart = (text: string) =>
      article(canvasElement, text).getByRole("button", { name: "いいね" });

    await expect(heart("自分の投稿").querySelector("svg")).not.toHaveStyle({
      fill: "none",
    });
    await expect(heart("他人の投稿").querySelector("svg")).toHaveStyle({
      fill: "none",
    });
  },
};

const mockReaction = () => {
  const spy = spyOn(window, "fetch").mockImplementation((url) =>
    url === "/api/reactions"
      ? Promise.resolve(
          Response.json({ uri: `at://${alice.did}/app.bsky.feed.like/new` }),
        )
      : new Promise(() => {}),
  );
  return () => spy.mockRestore();
};

export const ReactWithoutRefetch: Story = {
  name: "postToolbar-s4: いいね・リポストしても、表示中の投稿一覧を読み込み直さない",
  beforeEach: () => {
    withToolbarPosts();
    return mockReaction();
  },
  play: async ({ canvasElement }) => {
    const others = article(canvasElement, "他人の投稿");
    const like = others.getByRole("button", { name: "いいね" });
    const repost = others.getByRole("button", { name: "リポスト" });
    const timelineRequests = () =>
      spyOn(window, "fetch").mock.calls.filter(
        ([url]) => typeof url === "string" && url.startsWith("/api/timeline"),
      ).length;
    const before = timelineRequests();

    await userEvent.click(like);
    await userEvent.click(repost);
    await userEvent.click(
      others.getByText("リポスト", { selector: "[popover] button" }),
    );

    for (const button of [like, repost]) {
      await waitFor(() =>
        expect(button).not.toHaveAttribute("aria-disabled", "true"),
      );
      await expect(button).toHaveAttribute("aria-pressed", "true");
    }
    await expect(timelineRequests()).toBe(before);
  },
};

export const ReactToSamePosts: Story = {
  name: "postToolbar-s5: いいね・リポストは、画面に出ている同じ投稿のすべてに反映する",
  beforeEach: () => {
    const post = {
      uri: `at://${bob.did}/app.bsky.feed.post/1`,
      cid: "bafybob",
      authorHandle: bob.handle,
      text: "他人の投稿",
      indexedAt: new Date().toISOString(),
    };
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({
        posts: [post, { ...post, reasonRepost: { byHandle: alice.handle } }],
      }),
    );
    return mockReaction();
  },
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole("button", {
      name: "いいね",
    });
    await expect(buttons).toHaveLength(2);

    await userEvent.click(
      article(canvasElement, "他人の投稿").getByRole("button", {
        name: "いいね",
      }),
    );

    for (const button of buttons) {
      await waitFor(() =>
        expect(button).toHaveAttribute("aria-pressed", "true"),
      );
      await expect(button).toHaveTextContent("1");
    }
  },
};

export const LoadMoreFailed: Story = {
  name: "error-s2: 続きの読み込みに失敗したときは、再試行せずに「続きを読み込む」ボタンを表示する",
  beforeEach: () => {
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({
        posts: TimelineFeedStories.args.posts,
        cursor: "next",
      }),
    );
    let failed = false;
    const spy = spyOn(window, "fetch").mockImplementation((url) => {
      if (url !== "/api/timeline?cursor=next") return new Promise(() => {});
      if (failed) return Promise.resolve(Response.json({ posts: [] }));
      failed = true;
      return Promise.resolve(new Response(null, { status: 500 }));
    });
    return () => spy.mockRestore();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getAllByRole("article").at(-1)?.scrollIntoView();

    const button = await canvas.findByRole("button", {
      name: "続きを読み込む",
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    await expect(button).toBeVisible();

    await userEvent.click(button);

    await waitFor(() => expect(button).not.toBeInTheDocument());
  },
};

const setBackfillStatus = (
  status: Data<typeof backfillStatusLoader>["status"],
) => {
  queryClient.setQueryData<Data<typeof backfillStatusLoader>>(
    ["backfill-status"],
    {
      status,
    },
  );
};

export const BackfillInProgress: Story = {
  name: "backfillBanner-s1: 自分の同期中は「過去の投稿を同期しています」の帯を出す",
  beforeEach: () => setBackfillStatus("inProgress"),
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(/過去の投稿を同期しています/),
    ).toBeVisible();
  },
};

export const BackfillError: Story = {
  name: "backfillBanner-s2: 自分の同期がエラーなら、「過去の投稿を同期できていません」の帯を出す",
  beforeEach: () => setBackfillStatus("error"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/過去の投稿を同期できていません/),
    ).toBeVisible();
    await expect(canvas.queryByText(/過去の投稿を同期しています/)).toBeNull();
  },
};

export const BackfillCompleted: Story = {
  name: "backfillBanner-s3: 自分の同期が終わっていれば、帯を出さない",
  beforeEach: () => setBackfillStatus("completed"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("tab", { name: "フォロー中" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/過去の投稿を/)).toBeNull();
  },
};

const imagePost = (images: number) => ({
  uri: "at://did:plc:alice/app.bsky.feed.post/images",
  cid: "bafyimages",
  authorHandle: "alice.bsky.social",
  authorDisplayName: "Alice",
  text: "画像付きの投稿",
  replyCount: 0,
  repostCount: 0,
  likeCount: 0,
  indexedAt: new Date().toISOString(),
  images: Array.from({ length: images }, (_, i) => ({
    thumb: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23d97757'/%3E%3C/svg%3E#${i}`,
    fullsize: "",
    alt: "投稿画像",
    aspectRatio: { width: 1, height: 1 },
  })),
});

const setImagePost = (images: number) => () => {
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({ posts: [imagePost(images)] }),
  );
};

export const SingleImage: Story = {
  name: "postImages-s1: 1枚のときは、投稿の幅いっぱいに表示する",
  beforeEach: setImagePost(1),
  play: async ({ canvasElement }) => {
    const post = within(canvasElement).getByRole("article");
    const image = await within(post).findByRole("img", { name: "投稿画像" });

    await expect(image.getBoundingClientRect().width).toBe(
      within(post).getByText("画像付きの投稿").getBoundingClientRect().width,
    );
  },
};

export const ManyImages: Story = {
  name: "postImages-s2: 5枚以上のときは、横スクロールで表示する",
  beforeEach: setImagePost(5),
  play: async ({ canvasElement }) => {
    const post = within(canvasElement).getByRole("article");
    const [image] = await within(post).findAllByRole("img", {
      name: "投稿画像",
    });
    const scroller = image?.closest("button")?.parentElement;

    await expect(scroller).toBeTruthy();
    await expect(scroller?.scrollWidth).toBeGreaterThan(
      scroller?.clientWidth ?? 0,
    );
  },
};

const video = {
  playlist: "https://video.bsky.app/watch/did/cid/playlist.m3u8",
  thumbnail:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%23d97757'/%3E%3C/svg%3E",
  alt: "サンプル動画",
  aspectRatio: { width: 16, height: 9 },
};

const videoPost = {
  uri: "at://did:plc:alice/app.bsky.feed.post/video",
  cid: "bafyvideo",
  authorHandle: "alice.bsky.social",
  authorDisplayName: "Alice",
  text: "動画つきの投稿",
  indexedAt: new Date().toISOString(),
};

const withVideoPosts = (post: object) => () => {
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({ posts: [{ ...videoPost, ...post }] }),
  );
};

const player = (canvasElement: HTMLElement) =>
  waitFor(async () => {
    const el = within(canvasElement).getByLabelText("サンプル動画");
    await expect(el).toHaveProperty("tagName", "HLS-VIDEO");
    return el;
  });

export const VideoCenteredPlay: Story = {
  name: "postVideo-s1: 停止中は中央に再生ボタンを表示する",
  beforeEach: withVideoPosts({ video }),
  play: async ({ canvasElement }) => {
    await player(canvasElement);
    await expect(
      canvasElement.querySelector('[slot="centered-chrome"]'),
    ).toBeVisible();
  },
};

export const VideoTime: Story = {
  name: "postVideo-s2: 再生ボタンの横に、経過時間と動画の長さを表示する",
  beforeEach: withVideoPosts({ video }),
  play: async ({ canvasElement }) => {
    await player(canvasElement);
    const bar = canvasElement.querySelector("media-control-bar");
    await expect(bar?.querySelector("media-play-button")).not.toBeNull();
    await expect(bar?.querySelector("media-time-display")).not.toBeNull();
  },
};

export const VideoThumbnailAndLabel: Story = {
  name: "postVideo-s3: サムネイルを表示し、ALTをプレイヤーのラベルにする",
  beforeEach: withVideoPosts({ video }),
  play: async ({ canvasElement }) => {
    const el = await player(canvasElement);
    await expect(el).toHaveAttribute("poster", video.thumbnail);
  },
};

export const QuotedVideo: Story = {
  name: "postVideo-s4: 引用された投稿の動画も、引用した投稿の中に表示する",
  beforeEach: withVideoPosts({
    quote: { authorHandle: "bob.bsky.social", text: "引用された動画", video },
  }),
  play: async ({ canvasElement }) => {
    const el = await player(canvasElement);
    await expect(el.closest("blockquote")).not.toBeNull();
  },
};

const setSensitivePost = (post: object) => () => {
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({ posts: [{ ...imagePost(1), ...post }] }),
  );
};

export const SensitiveMedia: Story = {
  beforeEach: setSensitivePost({ labels: ["porn"], video }),
};

export const SensitiveMediaHidden: Story = {
  name: "sensitiveMedia-s1: porn・sexual・nudity・graphic-mediaのラベルが付いた投稿は、画像・動画の代わりに警告を表示する",
  beforeEach: setSensitivePost({ labels: ["graphic-media"], video }),
  play: async ({ canvasElement }) => {
    const post = within(canvasElement).getByRole("article");
    await expect(
      within(post).getByText("センシティブな可能性があるメディア"),
    ).toBeVisible();
    await expect(
      within(post).queryByRole("img", { name: "投稿画像" }),
    ).toBeNull();
    await expect(within(post).queryByLabelText("サンプル動画")).toBeNull();
  },
};

export const SensitiveMediaShown: Story = {
  name: "sensitiveMedia-s2: 警告の「表示」を押すと、隠した画像・動画を表示する",
  beforeEach: setSensitivePost({ labels: ["sexual"] }),
  play: async ({ canvasElement }) => {
    const post = within(canvasElement).getByRole("article");
    await userEvent.click(within(post).getByRole("button", { name: "表示" }));
    await expect(
      within(post).getByRole("img", { name: "投稿画像" }),
    ).toBeVisible();
  },
};

export const SensitiveQuotedMedia: Story = {
  name: "sensitiveMedia-s3: 引用された投稿にラベルが付いていれば、その画像・動画も隠す",
  beforeEach: setSensitivePost({
    images: undefined,
    quote: {
      authorHandle: "bob.bsky.social",
      text: "引用された投稿",
      images: imagePost(1).images,
      labels: ["nudity"],
    },
  }),
  play: async ({ canvasElement }) => {
    const quote = within(canvasElement).getByRole("blockquote");
    await expect(
      within(quote).getByText("センシティブな可能性があるメディア"),
    ).toBeVisible();
    await expect(
      within(quote).queryByRole("img", { name: "投稿画像" }),
    ).toBeNull();
  },
};

export const SensitiveLinkCard: Story = {
  name: "sensitiveMedia-s4: ラベルが付いた投稿は、リンクカードも隠す",
  beforeEach: setSensitivePost({
    images: undefined,
    labels: ["porn"],
    external: {
      uri: "https://example.com/sensitive",
      title: "隠すリンクカード",
      description: "説明",
    },
  }),
  play: async ({ canvasElement }) => {
    const post = within(canvasElement).getByRole("article");
    await expect(within(post).queryByText("隠すリンクカード")).toBeNull();
    await userEvent.click(within(post).getByRole("button", { name: "表示" }));
    await expect(within(post).getByText("隠すリンクカード")).toBeVisible();
  },
};

export const SensitiveAuthorAvatar: Story = {
  name: "sensitiveMedia-s5: ラベルが付いたアカウントの投稿には、投稿者のアイコンを出さない（引用された投稿も同じ）",
  beforeEach: setSensitivePost({
    images: undefined,
    authorAvatar: "https://cdn.example.com/img/avatar/plain/alice.jpg",
    authorLabels: ["porn"],
    quote: {
      authorHandle: "bob.bsky.social",
      authorAvatar: "https://cdn.example.com/img/avatar/plain/bob.jpg",
      authorLabels: ["nudity"],
      text: "引用された投稿",
    },
  }),
  play: async ({ canvasElement }) => {
    const post = within(canvasElement).getByRole("article");
    await expect(post.querySelectorAll("img")).toHaveLength(0);
    await expect(
      post.querySelectorAll('[data-testid="avatar-fallback"]'),
    ).toHaveLength(2);
  },
};

const dot =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23d97757'/%3E%3C/svg%3E";
const image = { thumb: dot, fullsize: dot, alt: "画像" };
const external = {
  uri: "https://example.com/quote",
  title: "リンクカードのタイトル",
  description: "リンクカードの説明",
};

const quoting = (post: Partial<TimelinePost>): Story => ({
  beforeEach: () => {
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>({
        posts: [
          {
            uri: "at://did:plc:erin/app.bsky.feed.post/1",
            cid: "bafyquote",
            authorHandle: "erin.bsky.social",
            text: "引用した投稿",
            indexedAt: new Date().toISOString(),
            ...post,
          },
        ],
      }),
    );
  },
});

const quote = (canvasElement: HTMLElement) =>
  within(canvasElement).getByRole("blockquote");

export const QuoteText: Story = {
  ...quoting({
    quote: {
      authorHandle: "alice.bsky.social",
      authorDisplayName: "Alice",
      text: "引用される投稿",
    },
  }),
  name: "quote-s1: 引用している投稿の投稿者名と本文を表示する",
  play: async ({ canvasElement }) => {
    const q = quote(canvasElement);
    await expect(q).toHaveTextContent("Alice");
    await expect(q).toHaveTextContent("@alice.bsky.social");
    await expect(q).toHaveTextContent("引用される投稿");
  },
};

export const QuoteWithMedia: Story = {
  ...quoting({
    images: [{ ...image, alt: "引用した投稿の画像" }],
    quote: { authorHandle: "alice.bsky.social", text: "引用される投稿" },
  }),
  name: "quote-s2: 画像付きの引用投稿は、画像と引用している投稿の両方を表示する",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("img", { name: "引用した投稿の画像" }),
    ).toBeVisible();
    await expect(quote(canvasElement)).toHaveTextContent("引用される投稿");
  },
};

export const QuoteImages: Story = {
  ...quoting({
    quote: {
      authorHandle: "alice.bsky.social",
      text: "引用される投稿",
      images: [{ ...image, alt: "引用される投稿の画像" }],
    },
  }),
  name: "quote-s3: 引用される投稿の画像を表示する",
  play: async ({ canvasElement }) => {
    await expect(
      within(quote(canvasElement)).getByRole("img", {
        name: "引用される投稿の画像",
      }),
    ).toBeVisible();
  },
};

export const QuoteAvatar: Story = {
  ...quoting({
    quote: {
      authorHandle: "alice.bsky.social",
      authorAvatar: dot,
      text: "引用される投稿",
    },
  }),
  name: "quote-s4: 引用されている投稿の投稿者のアバターを表示する",
  play: async ({ canvasElement }) => {
    await expect(quote(canvasElement).querySelector("img")).toHaveAttribute(
      "src",
      dot,
    );
  },
};

export const QuoteExternal: Story = {
  ...quoting({
    quote: {
      authorHandle: "alice.bsky.social",
      text: "引用される投稿",
      external,
    },
  }),
  name: "quote-s5: 引用される投稿のリンクカードを表示する",
  play: async ({ canvasElement }) => {
    await expect(
      within(quote(canvasElement)).getByRole("link", {
        name: /リンクカードのタイトル/,
      }),
    ).toHaveAttribute("href", external.uri);
  },
};

export const QuoteDeleted: Story = {
  ...quoting({ quoteUnavailable: "notFound" }),
  name: "quote-s6: 引用される投稿が削除されていれば、削除されたことを示す枠を表示する",
  play: async ({ canvasElement }) => {
    await expect(quote(canvasElement)).toHaveTextContent("削除されました");
  },
};

export const QuoteFeed: Story = {
  ...quoting({
    quotedFeed: {
      displayName: "フィード名",
      creatorHandle: "alice.bsky.social",
      description: "フィードの説明",
      url: "https://bsky.app/profile/did:plc:alice/feed/example",
    },
  }),
  name: "quote-s7: フィードジェネレーターの引用は、フィード名・作成者・説明を枠で表示する",
  play: async ({ canvasElement }) => {
    const q = quote(canvasElement);
    await expect(q).toHaveTextContent("フィード名");
    await expect(q).toHaveTextContent("@alice.bsky.social");
    await expect(q).toHaveTextContent("フィードの説明");
  },
};

export const QuoteFeedLink: Story = {
  ...QuoteFeed,
  name: "quote-s10: フィードジェネレーターの引用をタップすると、Blueskyのフィードページを新しいタブで開く",
  play: async ({ canvasElement }) => {
    const link = within(quote(canvasElement)).getByRole("link", {
      name: "フィードをBlueskyで開く",
    });
    await expect(link).toHaveAttribute(
      "href",
      "https://bsky.app/profile/did:plc:alice/feed/example",
    );
    await expect(link).toHaveAttribute("target", "_blank");
  },
};

export const QuoteLink: Story = {
  ...quoting({
    quote: {
      authorHandle: "alice.bsky.social",
      text: "引用される投稿 example.com/quote...",
      links: [{ byteStart: 22, byteEnd: 42, uri: "https://example.com/full" }],
    },
  }),
  name: "quote-s8: 引用される投稿の本文も、facetsの範囲をリンクにする",
  play: async ({ canvasElement }) => {
    await expect(
      within(quote(canvasElement)).getByRole("link", {
        name: "example.com/quote...",
      }),
    ).toHaveAttribute("href", "https://example.com/full");
  },
};

type Post = Data<typeof timelineLoader>["posts"][number];

const post = (id: string, overrides: Partial<Post> = {}): Post => ({
  uri: `at://did:plc:alice/app.bsky.feed.post/${id}`,
  cid: `bafy${id}`,
  authorHandle: "alice.bsky.social",
  authorDisplayName: "Alice",
  text: id,
  replyCount: 0,
  repostCount: 0,
  likeCount: 0,
  indexedAt: new Date().toISOString(),
  ...overrides,
});

const setPosts = (posts: Post[], cursor?: string) =>
  queryClient.setQueryData(
    ["timeline"],
    infinite<typeof timelineLoader>({ posts, cursor }),
  );

const link = ({
  text,
  label,
  feature,
}: {
  text: string;
  label: string;
  feature: Partial<TextLink>;
}) => {
  const encoder = new TextEncoder();
  const byteStart = encoder.encode(text.slice(0, text.indexOf(label))).length;
  return {
    text,
    links: [
      {
        byteStart,
        byteEnd: byteStart + encoder.encode(label).length,
        ...feature,
      },
    ],
  };
};

export const Counts: Story = {
  name: "timeline-s1: いいね数・リポスト数は1以上のときだけ表示する",
  beforeEach: () => {
    setPosts([
      post("反応あり", { likeCount: 1, repostCount: 1 }),
      post("反応なし"),
    ]);
  },
  play: async ({ canvasElement }) => {
    const article = (name: string) =>
      within(
        within(canvasElement).getByText(name).closest<HTMLElement>("article") ??
          canvasElement,
      );
    await expect(article("反応あり").getByTitle("1件のいいね")).toBeVisible();
    await expect(article("反応あり").getByTitle("1件のリポスト")).toBeVisible();
    await expect(article("反応なし").queryByTitle(/いいね/)).toBeNull();
    await expect(article("反応なし").queryByTitle(/リポスト/)).toBeNull();
  },
};

export const ExternalLink: Story = {
  name: "timeline-s2: 本文のfacetsのリンクは、そのURLを新しいタブで開くリンクにする",
  beforeEach: () => {
    const label = "example.com/timeline...";
    setPosts([
      post("link", {
        ...link({
          text: `日本語のあと ${label} 後ろ`,
          label,
          feature: { uri: "https://example.com/timeline/full" },
        }),
      }),
    ]);
  },
  play: async ({ canvasElement }) => {
    const anchor = within(canvasElement).getByRole("link", {
      name: "example.com/timeline...",
    });
    await expect(anchor).toHaveAttribute(
      "href",
      "https://example.com/timeline/full",
    );
    await expect(anchor).toHaveAttribute("target", "_blank");
  },
};

export const Mention: Story = {
  name: "timeline-s3: 本文のfacetsのメンションは、そのアカウントのプロフィール全体ページへのリンクにする",
  beforeEach: () => {
    setPosts([
      post("mention", {
        ...link({
          text: "こんにちは @bob.bsky.social さん",
          label: "@bob.bsky.social",
          feature: { did: "did:plc:bob" },
        }),
      }),
    ]);
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "@bob.bsky.social" }),
    ).toHaveAttribute("href", "/did:plc:bob");
  },
};

export const LoadingMore: Story = {
  name: "timeline-s4: 続きの古い投稿を読み込み終えるまで、一覧の下にスピナーを表示する",
  beforeEach: () => {
    setPosts([post("1")], "next");
    const spy = spyOn(window, "fetch").mockReturnValue(new Promise(() => {}));
    return () => spy.mockRestore();
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("status", { name: "続きを読み込み中" }),
    ).toBeVisible();
  },
};

export const Loading: Story = {
  name: "skeleton-s1: 画面は読み込みを待たずに表示し、読み込み終えるまでデータの場所にスケルトンを表示する",
  beforeEach: () => {
    queryClient.removeQueries({ queryKey: ["timeline"] });
    queryClient
      .query({
        queryKey: ["timeline"],
        queryFn: () => new Promise<never>(() => {}),
      })
      .catch(() => {});
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("tab", { name: "フォロー中" })).toBeVisible();
    await expect(
      canvas.getByRole("status", { name: "読み込み中" }),
    ).toBeVisible();
  },
};

export const ThreadOrder: Story = {
  name: "timeline-s6: 一覧に返信先の投稿があれば、間に別の投稿があっても返信先から古い順に続けて並べ、アイコンを線で繋げる",
  beforeEach: () => {
    const root = post("起点");
    setPosts([
      post("返信", { replyParentUri: root.uri }),
      post("間の投稿"),
      root,
    ]);
  },
  play: async ({ canvasElement }) => {
    const articles = within(canvasElement).getAllByRole("article");
    await expect(articles.map((a) => a.textContent)).toEqual([
      expect.stringContaining("起点"),
      expect.stringContaining("返信"),
      expect.stringContaining("間の投稿"),
    ]);
    await expect(
      within(canvasElement).getAllByTestId("thread-line"),
    ).toHaveLength(2);
  },
};

const reposted = () => {
  setPosts([
    post("repost", {
      reasonRepost: {
        byDisplayName: "Charlie",
        byHandle: "charlie.bsky.social",
      },
    }),
  ]);
};

export const RepostAboveAvatar: Story = {
  name: "timeline-s7: リポストした人の表示は投稿者のアイコンより上の行に出す",
  beforeEach: reposted,
  play: async ({ canvasElement }) => {
    const canvas = within(within(canvasElement).getByRole("article"));
    const top = (el?: HTMLElement) => el?.getBoundingClientRect().top ?? 0;
    await expect(top(canvas.getByText("Charlieがリポスト"))).toBeLessThan(
      top(canvas.getAllByRole("link", { name: "Alice" }).at(0)),
    );
  },
};

export const AuthorHandle: Story = {
  name: "timeline-s8: 投稿には投稿者の表示名の隣にハンドルを表示する",
  beforeEach: () => {
    setPosts([post("handle")]);
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(within(canvasElement).getByRole("article")).getByText(
        "@alice.bsky.social",
      ),
    ).toBeVisible();
  },
};

export const AuthorWithoutDisplayName: Story = {
  name: "timeline-s16: 表示名がないか空のアカウントの投稿には、名前の代わりにハンドルを1回だけ表示する",
  beforeEach: () => {
    setPosts([
      post("no-name", { authorDisplayName: undefined }),
      post("empty-name", { authorDisplayName: "" }),
    ]);
  },
  play: async ({ canvasElement }) => {
    const articles = within(canvasElement).getAllByRole("article");
    await expect(articles).toHaveLength(2);
    for (const article of articles) {
      await expect(
        within(article).getAllByText(/alice\.bsky\.social/),
      ).toHaveLength(1);
    }
  },
};

export const RepostLink: Story = {
  name: "timeline-s9: 「○○がリポスト」をタップすると、○○のプロフィール全体ページを開く",
  beforeEach: reposted,
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "Charlieがリポスト" }),
    ).toHaveAttribute("href", "/charlie.bsky.social");
  },
};

export const Hashtag: Story = {
  name: "timeline-s10: 本文のfacetsのハッシュタグは、そのタグを投稿タブで検索する検索ページ（`/search?q=%23タグ`）へのリンクにする",
  beforeEach: () => {
    setPosts([
      post("tag", {
        ...link({
          text: "こんにちは #タグ です",
          label: "#タグ",
          feature: { tag: "タグ" },
        }),
      }),
    ]);
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "#タグ" }),
    ).toHaveAttribute("href", `/search?${new URLSearchParams({ q: "#タグ" })}`);
  },
};

const omittedBeforeEach = () => {
  const chain = [post("t1")];
  for (const n of [2, 3, 4, 5]) {
    chain.push(post(`t${n}`, { replyParentUri: chain.at(-1)?.uri }));
  }
  setPosts(chain.reverse());
};

export const OmittedPosts: Story = {
  name: "timeline-s11: 線で繋げた投稿が4件以上ある場合は、起点・最後の投稿の返信先・最後の投稿の3件だけを表示する",
  beforeEach: omittedBeforeEach,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getAllByRole("article").map((a) => a.textContent),
    ).toEqual([
      expect.stringContaining("t1"),
      expect.stringContaining("t4"),
      expect.stringContaining("t5"),
    ]);
  },
};

export const OmittedPostsCount: Story = {
  name: "timeline-s12: 線で繋げた投稿を省略したら、起点と返信先の間に省略した件数を点線つきのリンクで表示する",
  beforeEach: omittedBeforeEach,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId("omitted-posts")).toHaveTextContent(
      "2件の投稿",
    );
  },
};

export const OmittedPostsLink: Story = {
  name: "timeline-s13: 省略した件数の表示は、最後の投稿のスレッドページへのリンクにする",
  beforeEach: omittedBeforeEach,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId("omitted-posts")).toHaveAttribute(
      "href",
      "/alice.bsky.social/post/t5",
    );
  },
};

export const DuplicatedPosts: Story = {
  name: "timeline-s17: 続きの投稿に表示済みの投稿が含まれていても、同じ投稿は1回だけ表示する",
  beforeEach: () => {
    const reasonRepost = {
      byDisplayName: "Charlie",
      byHandle: "charlie.bsky.social",
    };
    queryClient.setQueryData(
      ["timeline"],
      infinite<typeof timelineLoader>(
        { posts: [post("新しい投稿"), post("次の投稿")], cursor: "next" },
        {
          posts: [
            post("新しい投稿"),
            post("続きの投稿"),
            post("次の投稿", { reasonRepost }),
          ],
        },
      ),
    );
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement)
        .getAllByRole("article")
        .map((a) => a.textContent),
    ).toEqual([
      expect.stringContaining("新しい投稿"),
      expect.stringContaining("次の投稿"),
      expect.stringContaining("続きの投稿"),
      expect.stringMatching(/Charlieがリポスト.*次の投稿/),
    ]);
  },
};
