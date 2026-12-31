import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import {
  expect,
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
  indexedAt,
  infinite,
  queryClient,
} from "@/.storybook/query-client";
import TimelineFeedStories from "@/app/features/timeline/timeline-feed.stories";
import type { loader as membershipLoader } from "@/app/routes/api.list-membership.$did";
import type { loader as profileLoader } from "@/app/routes/api.profile.$handle";
import type { loader as postsLoader } from "@/app/routes/api.profile.$handle.posts";

import { ProfilePage } from "./profile-page";

type ProfileData = Data<typeof profileLoader>;

const seed = (patch: Partial<ProfileData> = {}) =>
  queryClient.setQueryData<ProfileData>(["profile", alice.handle], {
    profile: {
      ...alice,
      description: "Blueskyを使っています。",
      followsCount: 120,
      followersCount: 345,
    },
    isSelf: false,
    backfillStatus: "completed",
    ...patch,
  });

const seedPosts = (posts: Data<typeof postsLoader>["posts"], tab = "posts") =>
  queryClient.setQueryData(
    ["profile-posts", alice.handle, tab],
    infinite<typeof postsLoader>({ posts }),
  );

const pending = (key: string[]) =>
  queryClient
    .query({ queryKey: key, queryFn: () => new Promise<never>(() => {}) })
    .catch(() => {});

const meta = {
  beforeEach: () => {
    seed();
    seedPosts(TimelineFeedStories.args.posts);
  },
  component: ProfilePage,
  args: {
    handle: "alice.bsky.social",
  },
  parameters: {
    path: "/alice.bsky.social",
    layout: "fullscreen",
  },
} satisfies Meta<typeof ProfilePage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoPosts: Story = {
  beforeEach: () => {
    seed({
      profile: {
        did: alice.did,
        handle: alice.handle,
        displayName: alice.displayName,
        followsCount: 0,
        followersCount: 0,
      },
    });
    seedPosts([]);
  },
};

export const NonMember: Story = {
  beforeEach: () => {
    seed({ backfillStatus: undefined });
  },
};

export const NonMemberFollowedBy: Story = {
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        followsCount: 1,
        followersCount: 0,
        viewer: { followedBy: "at://did:plc:alice/app.bsky.graph.follow/1" },
      },
      backfillStatus: undefined,
    });
  },
};

export const NonMemberBadgeHelp: Story = {
  beforeEach: NonMember.beforeEach,
  decorators: [
    (Story) => {
      useEffect(() => {
        [...document.querySelectorAll<HTMLElement>("[popover]")]
          .find((el) => el.textContent.includes("一部のみ表示"))
          ?.showPopover();
      }, []);

      return <Story />;
    },
  ],
};

const main = (canvasElement: HTMLElement) =>
  within(within(canvasElement).getByRole("main"));

export const Self: Story = {
  name: "profile-s1: 自分のプロフィールにはフォローボタンを出さない",
  beforeEach: () => {
    seed({ isSelf: true });
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await expect(page.getByText(/^345$/)).toBeVisible();
    await expect(page.queryByRole("button", { name: /^フォロー/ })).toBeNull();
  },
};

export const FollowSubmitting: Story = {
  name: "profile-s2: フォローボタンは、押した結果が画面に反映されるまで押せない",
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        followsCount: 0,
        followersCount: 0,
        viewer: { following: "at://did:plc:alice/app.bsky.graph.follow/1" },
      },
    });
    const spy = spyOn(window, "fetch").mockReturnValue(new Promise(() => {}));
    return () => spy.mockRestore();
  },
  play: async ({ canvasElement }) => {
    const button = main(canvasElement).getByRole("button", {
      name: "フォロー中",
    });

    await userEvent.click(button);

    await expect(button).toHaveAttribute("aria-disabled", "true");
  },
};

export const Loading: Story = {
  name: "profile-s4: 開くとすぐ画面を出し、読み込み終えるまでバナー・アイコン・名前・自己紹介・投稿の場所をスケルトンにする",
  beforeEach: () => {
    queryClient.removeQueries({ queryKey: ["profile", alice.handle] });
    queryClient.removeQueries({ queryKey: ["profile-posts", alice.handle] });
    void pending(["profile", alice.handle]);
    void pending(["profile-posts", alice.handle, "posts"]);
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await expect(
      page.getAllByRole("status", { name: "読み込み中" }),
    ).toHaveLength(2);
    await expect(page.queryByText(/^@/)).toBeNull();
    await expect(page.queryByRole("tab", { name: "投稿" })).toBeNull();
    await expect(page.queryByText(/^\d+ フォロー$/)).toBeNull();
  },
};

export const TabLoading: Story = {
  name: "profile-s5: タブを切り替えると、ヘッダーとタブはそのままで、投稿の場所だけを読み込み終えるまでスケルトンにする",
  beforeEach: () => {
    void pending(["profile-posts", alice.handle, "media"]);
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await userEvent.click(page.getByRole("tab", { name: "メディア" }));

    await expect(
      page.getByRole("status", { name: "読み込み中" }),
    ).toBeVisible();
    await expect(page.getByText("345")).toBeVisible();
    await expect(page.getByRole("tab", { name: "メディア" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};

export const TabLoadingFromLists: Story = {
  name: "profile-s6: 「リスト」タブから他のタブに切り替えたときも、投稿の場所だけをスケルトンにする",
  beforeEach: () => {
    void pending(["lists", alice.handle]);
    void pending(["profile-posts", alice.handle, "media"]);
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await userEvent.click(page.getByRole("tab", { name: "リスト" }));
    await userEvent.click(page.getByRole("tab", { name: "メディア" }));

    await expect(
      page.getByRole("status", { name: "読み込み中" }),
    ).toBeVisible();
    await expect(page.getByText("345")).toBeVisible();
  },
};

const mobile = { viewport: { value: "mobile1" } };

export const Mobile: Story = { globals: mobile };

export const TabsOverflow: Story = {
  name: "profile-s21: タブは「投稿」「メディア」「いいね」「リプライ」「動画」「リスト」の順に並べ、幅に収まらない分は「その他」のメニューに入れる",
  globals: mobile,
  beforeEach: () => {
    seedPosts([]);
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await waitFor(() =>
      expect(page.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
        "投稿",
        "メディア",
        "その他",
      ]),
    );

    await userEvent.click(page.getByRole("tab", { name: "その他" }));

    for (const name of ["いいね", "リプライ", "動画", "リスト"]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }
  },
};

export const TabsOverflowSelected: Story = {
  name: "profile-s22: 「その他」のメニューから選んだタブは、「その他」の場所に名前を出す",
  globals: mobile,
  beforeEach: () => {
    void pending(["profile-posts", alice.handle, "video"]);
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await userEvent.click(await page.findByRole("tab", { name: "その他" }));
    await userEvent.click(page.getByRole("button", { name: "動画" }));

    await expect(page.getByRole("tab", { name: "動画" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.queryByRole("tab", { name: "その他" })).toBeNull();
  },
};

export const Links: Story = {
  name: "profile-s7: 自己紹介の下にプロフィールのリンクを丸いボタンで並べ、選ぶと新しいタブで開く",
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        followsCount: 0,
        followersCount: 0,
        links: [
          {
            uri: "at://a/app.bsky.actor.link/1",
            cid: "a",
            url: "https://example.com/blog",
            title: "ブログ",
          },
          {
            uri: "at://a/app.bsky.actor.link/2",
            cid: "b",
            url: "https://example.org/",
          },
        ],
      },
    });
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await expect(page.getByRole("link", { name: "ブログ" })).toHaveAttribute(
      "href",
      "https://example.com/blog",
    );
    await expect(
      page.getByRole("link", { name: "example.org" }),
    ).toHaveAttribute("target", "_blank");
  },
};

export const ViewOnBluesky: Story = {
  name: "profile-s19: 「…」メニューの「Blueskyで見る」で、公式のBlueskyのWebでプロフィールを新しいタブで開く",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      main(canvasElement).getByRole("button", { name: "その他" }),
    );
    const link = within(canvasElement).getByRole("link", {
      name: "Blueskyで見る",
    });
    await expect(link).toHaveAttribute(
      "href",
      `https://bsky.app/profile/${alice.handle}`,
    );
    await expect(link).toHaveAttribute("target", "_blank");
  },
};

export const AvatarFallback: Story = {
  name: "profile-s8: アイコンが未設定のアカウントには、人型のシルエットを出す（アイコンを出すすべての場所で共通）",
  play: async ({ canvasElement }) => {
    await expect(
      main(canvasElement)
        .getByRole("button", { name: "アイコンを拡大" })
        .querySelector('[data-testid="avatar-fallback"]'),
    ).toBeVisible();
  },
};

export const SensitiveProfileMedia: Story = {
  name: "profile-s20: porn・sexual・nudity・graphic-mediaのラベルが付いたアカウントのプロフィールには、アイコン・バナーを出さない",
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        avatar: "https://cdn.example.com/img/avatar/plain/alice.jpg",
        banner: "https://cdn.example.com/img/banner/plain/alice.jpg",
        labels: [
          {
            src: alice.did,
            uri: `at://${alice.did}/app.bsky.actor.profile/self`,
            val: "porn",
            cts: indexedAt,
          },
        ],
      },
    });
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await expect(
      page
        .getByRole("button", { name: "アイコンを拡大" })
        .querySelector('[data-testid="avatar-fallback"]'),
    ).toBeVisible();
    await expect(
      page.queryByRole("button", { name: "バナーを拡大" }),
    ).toBeNull();
  },
};

export const FollowedBy: Story = {
  name: "profile-s9: 自分をフォローしているアカウントには、ハンドルの横に「フォローされています」を出す",
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        followsCount: 0,
        followersCount: 0,
        viewer: { followedBy: "at://did:plc:alice/app.bsky.graph.follow/1" },
      },
    });
  },
  play: async ({ canvasElement }) => {
    await expect(
      main(canvasElement).getByText("フォローされています"),
    ).toBeVisible();
  },
};

const knownFollowers = {
  count: 14,
  followers: [
    { ...bob },
    { did: "did:plc:carol", handle: "carol.bsky.social" } as const,
    {
      did: "did:plc:dave",
      handle: "dave.bsky.social",
      displayName: "Dave",
    } as const,
  ],
};

export const KnownFollowers: Story = {
  name: "profile-s12: 知り合い（自分のフォローのうち、そのアカウントをフォローしている人）がいるときは、フォロー数の下にアイコンと「Bob、Carolほか12人がフォローしています」を出す",
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        followsCount: 120,
        followersCount: 345,
        viewer: { knownFollowers },
      },
    });
  },
  play: async ({ canvasElement }) => {
    await expect(
      main(canvasElement).getByRole("link", {
        name: "Bob、carol.bsky.socialほか12人がフォローしています",
      }),
    ).toBeVisible();
  },
};

export const KnownFollowersLink: Story = {
  name: "profile-s14: 知り合いの行を選ぶと、フォロワー一覧の「知り合い」タブに移動する",
  beforeEach: KnownFollowers.beforeEach,
  play: async ({ canvasElement }) => {
    await expect(
      main(canvasElement).getByRole("link", {
        name: "Bob、carol.bsky.socialほか12人がフォローしています",
      }),
    ).toHaveAttribute("href", "/alice.bsky.social/followers?filter=known");
  },
};

export const NoKnownFollowers: Story = {
  name: "profile-s13: 知り合いがいないときと自分のプロフィールでは、知り合いの行を出さない",
  play: async ({ canvasElement }) => {
    await expect(main(canvasElement).getByText("345")).toBeVisible();
    await expect(
      main(canvasElement).queryByText(/がフォローしています/),
    ).toBeNull();
  },
};

export const KnownFollowersView: Story = {
  beforeEach: KnownFollowers.beforeEach,
};

export const UntrackedBadge: Story = {
  name: "profile-s10: メンバーでないときは、ハンドルの横に「一部のみ表示」を出す",
  beforeEach: NonMember.beforeEach,
  play: async ({ canvasElement }) => {
    await expect(
      main(canvasElement).getByRole("button", { name: "一部のみ表示" }),
    ).toBeVisible();
  },
};

export const UntrackedBadgeHelp: Story = {
  name: "profile-s17: 「一部のみ表示」を押すと、メンバーではないため一部のデータのみ表示されていることを出す",
  beforeEach: NonMember.beforeEach,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      main(canvasElement).getByRole("button", { name: "一部のみ表示" }),
    );
    await expect(
      within(canvasElement).getByText(
        "メンバーではないため一部のデータのみ表示されています。",
      ),
    ).toBeVisible();
  },
};

export const UntrackedBadgeMore: Story = {
  name: "profile-s18: 「一部のみ表示」の説明の「詳しく」を押すと、「Subscopeとは」を開く",
  beforeEach: NonMember.beforeEach,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      main(canvasElement).getByRole("button", { name: "一部のみ表示" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "詳しく" }));
    await expect(
      canvas.getByRole("dialog", { name: "Subscopeとは" }),
    ).toBeVisible();
  },
};

export const IncompleteNotice: Story = {
  name: "profile-s11: メンバーでないときは、全てのタブの下に、表示が不十分な場合があることを出す",
  beforeEach: () => {
    seed({ backfillStatus: undefined });
    seedPosts([], "likes");
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    const notice = page.getByText(
      "このアカウントは一部のデータだけを保存しているため、投稿などが表示されないことがあります。",
    );
    await expect(notice).toBeVisible();

    await userEvent.click(page.getByRole("tab", { name: "いいね" }));

    await expect(notice).toBeVisible();
  },
};

export const MemberNoNotice: Story = {
  name: "profile-s16: メンバーのプロフィールには、表示が不十分であることの案内を出さない",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await expect(page.getByRole("tab", { name: "投稿" })).toBeVisible();
    await expect(page.queryByText(/一部のデータだけを保存/)).toBeNull();
  },
};

const svg = (color: string): `data:${string}` =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%23${color}'/%3E%3C/svg%3E`;

export const ImageViewerProfile: Story = {
  name: "imageViewer-s7: プロフィールのアイコンかバナーを選ぶと、拡大して表示する",
  beforeEach: () => {
    seed({
      profile: {
        ...alice,
        avatar: svg("d97750"),
        banner: svg("d97751"),
        followsCount: 0,
        followersCount: 0,
      },
    });
    seedPosts([]);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dialog = () =>
      screen.queryByRole("dialog", { name: "画像の拡大表示" });
    const viewerSrc = () => dialog()?.querySelector("img")?.getAttribute("src");

    await userEvent.click(
      await canvas.findByRole("button", { name: "アイコンを拡大" }),
    );
    await waitFor(() => expect(viewerSrc()).toBe(svg("d97750")));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).toBeNull());
    await userEvent.click(canvas.getByRole("button", { name: "バナーを拡大" }));
    await waitFor(() => expect(viewerSrc()).toBe(svg("d97751")));
  },
};

export const TabsStayInPlaceOnSlowScroll: Story = {
  name: "layout-s16: モバイルでタブが画面上端に届く前にヘッダーが隠れても、タブはその場から動かさない",
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    canvasElement
      .querySelector("main")
      ?.style.setProperty("min-height", "3000px");
    const tablist = within(canvasElement).getByRole("tablist");
    const header = canvasElement.querySelector("header");
    const tabs = tablist.closest(".sticky");
    const firstPost = tabs?.nextElementSibling;
    window.scrollTo(0, 100);
    await waitFor(() => expect(header?.dataset.visible).toBe("false"));
    await expect(tablist.getBoundingClientRect().top).toBeGreaterThan(56);
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(firstPost?.getBoundingClientRect().top).toBeCloseTo(
      tabs?.getBoundingClientRect().bottom ?? 0,
      0,
    );
  },
};

export const TabsPinnedOnScroll: Story = {
  name: "layout-s10: モバイルでは、ヘッダーを隠すと画面の中のタブだけを画面上端に残し、ヘッダーを再び出すとタブもその下に戻す",
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    canvasElement
      .querySelector("main")
      ?.style.setProperty("min-height", "3000px");
    const tab = within(canvasElement).getByRole("tab", { name: "投稿" });
    const header = canvasElement.querySelector("header");
    window.scrollTo(0, 1000);
    await waitFor(() => expect(header?.dataset.visible).toBe("false"));
    await waitFor(() => expect(tab.getBoundingClientRect().y).toBeLessThan(56));
    await expect(tab.getBoundingClientRect().bottom).toBeGreaterThan(0);
    window.scrollTo(0, 900);
    await waitFor(() =>
      expect(tab.getBoundingClientRect().y).toBeGreaterThanOrEqual(56),
    );
  },
};

export const TabSwitchShowsStart: Story = {
  name: "layout-s23: 画面の中のタブが上端に固定されているときに切り替えると、選んだタブの内容を先頭から表示する",
  globals: { viewport: { value: "mobile1" } },
  beforeEach: () => {
    seedPosts(TimelineFeedStories.args.posts, "media");
  },
  play: async ({ canvasElement }) => {
    canvasElement
      .querySelector("main")
      ?.style.setProperty("min-height", "3000px");
    const page = within(canvasElement);
    const header = canvasElement.querySelector("header");
    const tabs = page.getByRole("tablist").closest(".sticky");
    window.scrollTo(0, 1000);
    await waitFor(() => expect(header?.dataset.visible).toBe("false"));

    await userEvent.click(page.getByRole("tab", { name: "メディア" }));

    await waitFor(async () => {
      await expect(header?.dataset.visible).toBe("true");
      await expect(tabs?.getBoundingClientRect().top).toBeCloseTo(56, 0);
      await expect(
        tabs?.nextElementSibling?.getBoundingClientRect().top,
      ).toBeCloseTo(tabs?.getBoundingClientRect().bottom ?? 0, 0);
    });
  },
};

const seedMembership = (lists: Data<typeof membershipLoader>["lists"]) =>
  queryClient.setQueryData(["listMembership", alice.did], {
    pages: [{ lists }],
    pageParams: [undefined],
  });

const openAddToList = async (canvasElement: HTMLElement) => {
  await userEvent.click(
    main(canvasElement).getByRole("button", { name: "その他" }),
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "リストに追加" }),
  );
  return within(await screen.findByRole("dialog", { name: "リストに追加" }));
};

const membershipLists: Data<typeof membershipLoader>["lists"] = [
  {
    uri: "at://did:plc:me/app.bsky.graph.list/1",
    rkey: "1",
    creatorDid: "did:plc:me",
    name: "技術系",
    description: "Webとプロトコルの話をする人",
    listItemUri: "at://did:plc:me/app.bsky.graph.listitem/1",
  },
  {
    uri: "at://did:plc:me/app.bsky.graph.list/2",
    rkey: "2",
    creatorDid: "did:plc:me",
    name: "友だち",
  },
];

export const AddToListDialog: Story = {
  name: "list-s8: 「リストに追加」ダイアログは自分のキュレーションリストを新しい順に並べ、入っているリストに「削除」、入っていないリストに「追加」を出す",
  beforeEach: () => {
    seedMembership(membershipLists);
  },
  play: async ({ canvasElement }) => {
    const dialog = await openAddToList(canvasElement);

    await expect(dialog.getByText("技術系")).toBeVisible();
    await expect(dialog.getByText("友だち")).toBeVisible();
    await expect(
      dialog.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["削除", "追加", "完了"]);
  },
};

export const AddToListLoading: Story = {
  name: "list-s10: 「リストに追加」ダイアログは読み込み中にスケルトンを出し、リストが無いときは「リストがありません。」と管理画面へのリンクを出す",
  beforeEach: () => {
    void pending(["listMembership", alice.did]);
  },
  play: async ({ canvasElement }) => {
    const dialog = await openAddToList(canvasElement);
    await expect(
      dialog.getByRole("status", { name: "読み込み中" }),
    ).toBeVisible();

    seedMembership([]);

    await expect(
      await dialog.findByRole("link", { name: "リストを作成" }),
    ).toHaveAttribute("href", "/lists");
  },
};

export const EditWithBrokenImage: Story = {
  name: "profile-s23: プロフィールの編集で読み込めない画像を選ぶと保存せず、エラーを表示する",
  beforeEach: () => {
    seed({ isSelf: true });
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      main(canvasElement).getByRole("button", { name: "プロフィールを編集" }),
    );
    const dialog = within(
      screen.getByRole("dialog", { name: "プロフィールを編集" }),
    );
    const { files, items } = new DataTransfer();
    items.add(new File(["broken"], "broken.png", { type: "image/png" }));
    dialog.getByLabelText<HTMLInputElement>("アイコン").files = files;

    await userEvent.click(dialog.getByRole("button", { name: "保存する" }));

    await expect(
      await dialog.findByText("読み込めない画像があります"),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "保存する" }),
    ).toBeEnabled();
  },
};
