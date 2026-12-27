import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from "@playwright/test";

import { menuItemClick } from "../../helpers/menu";
import { createRecord, follow, PDS_URL, putRecord } from "../../helpers/pds";

const createPosts = async (request: APIRequestContext, texts: string[]) => {
  const session = await request.post(
    `${PDS_URL}/xrpc/com.atproto.server.createSession`,
    { data: { identifier: "alice.test", password: "password" } },
  );
  const { did, accessJwt } = await session.json();
  await request.post(`${PDS_URL}/xrpc/com.atproto.repo.putRecord`, {
    headers: { Authorization: `Bearer ${accessJwt}` },
    data: {
      repo: did,
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: { displayName: "Alice" },
    },
  });
  for (const text of texts) {
    await request.post(`${PDS_URL}/xrpc/com.atproto.repo.createRecord`, {
      headers: { Authorization: `Bearer ${accessJwt}` },
      data: {
        repo: did,
        collection: "app.bsky.feed.post",
        record: { text, createdAt: new Date().toISOString() },
      },
    });
  }
};

const createNumberedPosts = async (
  request: APIRequestContext,
  label: string,
) => {
  const texts = Array.from({ length: 55 }, (_, i) => `${label}: 投稿${i + 1}`);
  await createPosts(request, texts);
  return texts.reverse();
};

test.describe("タイムライン", () => {
  test("timeline-e1: 自分とフォロー先の投稿を、新しいものほど上に並べる", async ({
    page,
    request,
  }) => {
    const texts = ["timeline-e1: 古い投稿", "timeline-e1: 新しい投稿"];
    await createPosts(request, texts);
    texts.reverse();

    await page.goto("/");

    await expect(async () => {
      await page.reload();
      await expect(page.getByText(/^timeline-e1: /)).toHaveText(texts, {
        timeout: 1000,
      });
    }).toPass();
  });

  test("timeline-e3: 一番下の2画面分手前までスクロールすると、続きの古い投稿を読み込む", async ({
    page,
    request,
  }) => {
    const texts = await createNumberedPosts(request, "timeline-e3");

    await expect(async () => {
      await page.goto("/");
      await expect(page.getByText(/^timeline-e3: /)).toHaveText(
        texts.slice(0, 50),
        { timeout: 1000 },
      );
      await page.evaluate(() =>
        window.scrollTo(
          0,
          document.body.scrollHeight - window.innerHeight * 2.5,
        ),
      );
      await expect(page.getByText(/^timeline-e3: /)).toHaveText(texts, {
        timeout: 1000,
      });
    }).toPass();
  });

  test("timeline-e6: 投稿は1回に50件ずつ読み込む", async ({
    page,
    request,
  }) => {
    const texts = await createNumberedPosts(request, "timeline-e6");

    await expect(async () => {
      await page.goto("/");
      await expect(page.getByText(/^timeline-e6: /)).toHaveText(
        texts.slice(0, 50),
        { timeout: 1000 },
      );
    }).toPass();
  });

  test("timeline-e8: 表示中は60秒ごとに投稿を自動で読み込み直す", async ({
    page,
    request,
  }) => {
    await createPosts(request, [`timeline-e8: ${Date.now()}`]);
    await page.clock.install();
    await expect(async () => {
      await page.goto("/");
      await expect(page.getByText("timeline-e8:")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    const newText = `timeline-e8-new: ${Date.now()}`;
    await createPosts(request, [newText]);
    await expect(async () => {
      await page.clock.fastForward(60_000);
      await expect(page.getByText(newText)).toBeVisible({ timeout: 1000 });
    }).toPass();
  });

  const openRefreshing = async (
    { page, request }: { page: Page; request: APIRequestContext },
    label: string,
  ) => {
    await createPosts(request, [`${label}: ${Date.now()}`]);
    await page.clock.install();
    await expect(async () => {
      await page.goto("/");
      await expect(page.getByText(`${label}:`)).toBeVisible({ timeout: 1000 });
    }).toPass();
    const spinner = page.getByRole("status", { name: "タイムラインを更新中" });
    await expect(spinner).toBeHidden();
    let release: (v: unknown) => void = () => {};
    const gate = new Promise((resolve) => (release = resolve));
    await page.route("**/api/timeline*", async (route) => {
      await gate;
      await route.continue();
    });
    await page.clock.fastForward(60_000);
    await expect(spinner).toBeVisible();
    return { spinner, release: () => release(undefined) };
  };

  test("timeline-e10: 自動更新の読み込み中は、スピナー付きの「更新中」の表示を、上部のタブのすぐ下に投稿へ重ねて浮かせる", async ({
    page,
    request,
  }) => {
    const { spinner, release } = await openRefreshing(
      { page, request },
      "timeline-e10",
    );
    const isOnTop = await spinner.evaluate((el) => {
      if (el.parentElement) el.parentElement.style.pointerEvents = "auto";
      const rect = el.getBoundingClientRect();
      const hit = document.elementFromPoint(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
      );
      return el.contains(hit);
    });
    expect(isOnTop).toBe(true);
    release();
    await expect(spinner).toBeHidden();
  });

  test("timeline-e11: 「更新中」の表示は、スクロールしても上部のタブと一緒に動く", async ({
    page,
    request,
  }) => {
    const { spinner, release } = await openRefreshing(
      { page, request },
      "timeline-e11",
    );
    await page.addStyleTag({ content: "main { min-height: 3000px }" });
    const tablist = page.getByRole("tablist");
    const gap = async () =>
      ((await spinner.boundingBox())?.y ?? 0) -
      ((await tablist.boundingBox())?.y ?? 0);
    const gapBefore = await gap();
    await page.mouse.wheel(0, 300);
    await expect(async () => {
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    }).toPass();
    expect(await gap()).toBe(gapBefore);
    release();
    await expect(spinner).toBeHidden();
  });

  test("timeline-e9: 選択中のタブか、同じタイムラインを指すメニューのホームをタップすると、先頭へスクロールして読み込み直し、その間「更新中」を出す", async ({
    page,
    request,
  }) => {
    await createPosts(request, [`timeline-e9: ${Date.now()}`]);
    await expect(async () => {
      await page.goto("/");
      await expect(page.getByText("timeline-e9:")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    const spinner = page.getByRole("status", { name: "タイムラインを更新中" });
    await expect(spinner).toBeHidden();
    let release: (v: unknown) => void = () => {};
    const gate = new Promise((resolve) => (release = resolve));
    await page.route("**/api/timeline*", async (route) => {
      await gate;
      await route.continue();
    });

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "ホーム" })
      .click();

    await expect(spinner).toBeVisible();
    release(undefined);
    await expect(spinner).toBeHidden();

    await page.unroute("**/api/timeline*");
    await page.getByRole("tab", { name: "フォロー中" }).click();
    await expect(page).toHaveURL("/");
  });

  test("timeline-e4: 投稿の時刻はブラウザの現在時刻からの経過時間で表示する", async ({
    page,
    request,
  }) => {
    const text = "timeline-e4: 投稿";
    await createPosts(request, [text]);
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.clock.setFixedTime(Date.now() + 3 * 60 * 60 * 1000);

    const article = page.getByRole("article").filter({ hasText: text });
    await expect(async () => {
      await page.goto("/");
      await expect(article).toBeVisible({ timeout: 1000 });
    }).toPass();

    await expect(article.getByText("3時間")).toBeVisible();
    expect(errors.filter((e) => /hydrat/i.test(e))).toEqual([]);
  });

  test("timeline-e2: 返信先かスレッドの起点が他人の投稿であるリプライは含めず、親投稿に返信の件数を表示する", async ({
    page,
  }) => {
    await follow("alice.test", "bob.test");
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: {},
    });
    const parent = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "timeline-e2: 親投稿",
      createdAt: new Date().toISOString(),
    });
    await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: "timeline-e2: 返信",
      reply: { root: parent, parent },
      createdAt: new Date().toISOString(),
    });

    await page.goto("/");

    const parentPost = page
      .getByRole("article")
      .filter({ hasText: "timeline-e2: 親投稿" });
    await expect(async () => {
      await page.reload();
      await expect(parentPost.getByTitle("1件の返信")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    await expect(page.getByText("timeline-e2: 返信")).toHaveCount(0);
  });

  test("timeline-e5: 返信先とスレッドの起点がどちらも投稿者自身の投稿であるリプライは含める", async ({
    page,
  }) => {
    const root = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "timeline-e5: 起点",
      createdAt: new Date().toISOString(),
    });
    const parent = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "timeline-e5: 1つ目の返信",
      reply: { root, parent: root },
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "timeline-e5: 2つ目の返信",
      reply: { root, parent },
      createdAt: new Date().toISOString(),
    });

    await page.goto("/");

    await expect(async () => {
      await page.reload();
      await expect(page.getByText(/^timeline-e5: /)).toHaveCount(3, {
        timeout: 1000,
      });
    }).toPass();
  });
});

test.describe("ローカルタイムライン", () => {
  test("localTimeline-e1: 「ローカル」タブを選ぶと、このサーバーのメンバーの投稿を新しいものほど上に表示する", async ({
    page,
    request,
  }) => {
    const texts = [
      "localTimeline-e1: 古い投稿",
      "localTimeline-e1: 新しい投稿",
    ];
    await createPosts(request, texts);
    texts.reverse();

    await expect(async () => {
      await page.goto("/");
      await page.getByRole("tab", { name: "ローカル" }).click();
      await expect(page.getByText(/^localTimeline-e1: /)).toHaveText(texts, {
        timeout: 1000,
      });
    }).toPass();
  });

  test("localTimeline-e2: 「ローカル」タブには、メンバーではないアカウントの投稿は、メンバーのフォロー先でも出さない", async ({
    page,
    request,
  }) => {
    await follow("alice.test", "heidi.test");
    await createRecord("heidi.test", {
      $type: "app.bsky.feed.post",
      text: "localTimeline-e2: メンバーではない人の投稿",
      createdAt: new Date().toISOString(),
    });
    await createPosts(request, ["localTimeline-e2: メンバーの投稿"]);

    await expect(async () => {
      await page.goto("/");
      await page.getByRole("tab", { name: "ローカル" }).click();
      await expect(
        page.getByText("localTimeline-e2: メンバーの投稿"),
      ).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(
      page.getByText("localTimeline-e2: メンバーではない人の投稿"),
    ).toBeHidden();
  });

  test("localTimeline-e3: 「フォロー中」タブを選ぶと、フォロー中のタイムラインに戻る", async ({
    page,
    request,
  }) => {
    await createPosts(request, ["localTimeline-e3: 投稿"]);

    await page.goto("/");
    await page.getByRole("tab", { name: "ローカル" }).click();
    await page.getByRole("tab", { name: "フォロー中" }).click();

    await expect(page.getByRole("tab", { name: "フォロー中" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("localTimeline-e4: 「フォロー中」「ローカル」のタブを切り替えても、URLは変えない", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("tab", { name: "ローカル" }).click();

    await expect(page.getByRole("tab", { name: "ローカル" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page).toHaveURL("/");
  });

  test("localTimeline-e13: 「ローカル」タブから別の画面へ移って戻ると、「ローカル」タブを選んだまま表示する", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "ローカル" }).click();
    await page.getByRole("link", { name: "新規投稿" }).click();
    await expect(page).toHaveURL("/compose");
    await page.getByRole("button", { name: "戻る" }).click();

    await expect(page.getByRole("tab", { name: "ローカル" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});

test.describe("ローカルタイムライン（未ログイン）", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("localTimeline-e5: ログインしていなくてもトップページを開け、タブを出さずにローカルタイムラインを表示する", async ({
    page,
    request,
  }) => {
    await createPosts(request, ["localTimeline-e5: 投稿"]);

    await expect(async () => {
      await page.goto("/");
      await expect(page.getByText("localTimeline-e5: 投稿")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("tab")).toHaveCount(0);
  });

  test("localTimeline-e6: ログインしていないときは、メニューの代わりに「ログイン」「新規登録」のボタンを出す", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("link", { name: "ログイン" })).toBeVisible();
    await expect(page.getByRole("link", { name: "新規登録" })).toBeVisible();
    await expect(page.getByRole("link", { name: "通知" })).toBeHidden();
  });

  test("localTimeline-e7: 「新規登録」のボタンを押すと、ログイン画面の「新規登録」タブを開く", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "新規登録" }).click();

    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("tab", { name: "新規登録" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("localTimeline-e14: 「ログイン」のボタンを押すと、ログイン画面の「ログイン」タブを開く", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "ログイン" }).click();

    await expect(page.getByRole("tab", { name: "ログイン" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  const openGuestPost = async (
    { page, request }: { page: Page; request: APIRequestContext },
    text: string,
  ) => {
    await createPosts(request, [text]);
    const article = page.getByRole("article").filter({ hasText: text });
    await expect(async () => {
      await page.goto("/");
      await expect(article).toBeVisible({ timeout: 1000 });
    }).toPass();
    return article;
  };

  test("localTimeline-e8: ログインしていないときに投稿を押すと、ログイン画面に移る", async ({
    page,
    request,
  }) => {
    const article = await openGuestPost(
      { page, request },
      "localTimeline-e8: 投稿",
    );
    await article.getByRole("link", { name: "スレッドを開く" }).click();

    await expect(page).toHaveURL("/login");
  });

  test("localTimeline-e9: ログインしていないときに、返信・リポスト・引用・いいねを押すと、ログイン画面に移る", async ({
    page,
    request,
  }) => {
    const article = await openGuestPost(
      { page, request },
      "localTimeline-e9: 投稿",
    );
    for (const name of ["返信", "リポスト", "引用", "いいね"]) {
      await page.goto("/");
      if (name === "リポスト" || name === "引用") {
        await article.locator("button[aria-pressed]").first().click();
        await article
          .locator("[popover]")
          .getByRole("button", { name, exact: true })
          .click(menuItemClick);
      } else {
        await article.getByRole("button", { name }).click();
      }

      await expect(page).toHaveURL("/login");
    }
  });

  test("localTimeline-e11: ログインしていないときにログイン画面へ移ったあと、戻るとトップページに戻る", async ({
    page,
    request,
  }) => {
    const article = await openGuestPost(
      { page, request },
      "localTimeline-e11: 投稿",
    );
    for (const target of [
      article.getByRole("link", { name: "スレッドを開く" }),
      article.getByRole("link", { name: "Alice" }).first(),
      article.getByRole("button", { name: "いいね" }),
    ]) {
      await page.goto("/");
      await target.click();
      await expect(page).toHaveURL("/login");

      await page.goBack();

      await expect(page).toHaveURL("/");
    }
  });
});
