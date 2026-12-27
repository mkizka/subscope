import { AtUri } from "@atproto/syntax";
import { expect, type Page, test } from "@playwright/test";

import { menuItemClick } from "../../helpers/menu";
import { createRecord, putRecord } from "../../helpers/pds";

const threadPath = (uri: string) => `/alice.test/post/${new AtUri(uri).rkey}`;

const post = (text: string, parent?: { uri: string; cid: string }) =>
  createRecord("alice.test", {
    $type: "app.bsky.feed.post",
    text,
    reply: parent && { root: parent, parent },
    createdAt: new Date().toISOString(),
  });

const openThread = async (
  page: Page,
  { uri, text }: { uri: string; text: string },
) => {
  await page.goto("/");
  await page.waitForURL("/");
  await expect(async () => {
    await page.goto(threadPath(uri));
    await expect(
      page.getByRole("region", { name: "スレッド" }).getByText(text),
    ).toBeVisible({ timeout: 1000 });
  }).toPass();
};

test.describe("スレッド", () => {
  test("thread-e1: タイムラインや検索結果の投稿を選ぶと、その投稿のスレッドを開く", async ({
    page,
  }) => {
    const text = "thread-e1: 投稿";
    await post(text);

    await page.goto("/");
    const article = page.getByRole("article").filter({ hasText: text });
    await expect(async () => {
      await page.reload();
      await expect(article).toBeVisible({ timeout: 1000 });
    }).toPass();
    await article.getByRole("link", { name: "スレッドを開く" }).click();

    await expect(page).toHaveURL(/\/alice\.test\/post\/\w+$/);
    await expect(
      page.getByRole("region", { name: "スレッド" }).getByText(text),
    ).toBeVisible();
  });

  test("thread-e17: 投稿を選ぶと、返信の読み込みを待たずに、選んだ投稿を先に表示する", async ({
    page,
  }) => {
    const text = "thread-e17: 投稿";
    const root = await post(text);
    await post("thread-e17: 返信", root);
    const article = page.getByRole("article").filter({ hasText: text });
    await page.goto("/");
    await expect(async () => {
      await page.reload();
      await expect(article.getByTitle("1件の返信")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/thread?*", async (route) => {
      await released;
      await route.continue();
    });

    await article.getByRole("link", { name: "スレッドを開く" }).click();

    await expect(page.getByLabel("選んだ投稿")).toContainText(text);
    const reply = page
      .getByRole("region", { name: "スレッド" })
      .getByText("thread-e17: 返信");
    await expect(reply).toBeHidden();
    release();
    await expect(reply).toBeVisible();
  });

  test("thread-e2: 親投稿はこのサーバーにあるところまでさかのぼって上に、直下の返信は下に並べる", async ({
    page,
  }) => {
    const grandparent = await post("thread-e2: 親の親");
    const parent = await post("thread-e2: 親", grandparent);
    const target = await post("thread-e2: 投稿", parent);
    await post("thread-e2: 返信", target);

    await openThread(page, { uri: target.uri, text: "thread-e2: 返信" });

    await expect(
      page.getByRole("region", { name: "スレッド" }).getByText(/^thread-e2: /),
    ).toHaveText([
      "thread-e2: 親の親",
      "thread-e2: 親",
      "thread-e2: 投稿",
      "thread-e2: 返信",
    ]);
  });

  test("thread-e3: /ハンドル/post/rkey を開くと、その投稿のスレッドを表示する", async ({
    page,
  }) => {
    const text = "thread-e3: 投稿";
    const { uri } = await post(text);

    await openThread(page, { uri, text });
  });

  test("thread-e4: 見出しの戻るボタンを押すと、スレッドを開く前の画面に戻る", async ({
    page,
  }) => {
    const text = "thread-e4: 投稿";
    await post(text);
    const search = `/search?${new URLSearchParams({ q: text })}`;
    const article = page.getByRole("article").filter({ hasText: text });
    await expect(async () => {
      await page.goto(search);
      await expect(article).toBeVisible({ timeout: 1000 });
    }).toPass();
    await article.getByRole("link", { name: "スレッドを開く" }).click();
    await page.getByRole("button", { name: "戻る" }).click();

    await expect(page).toHaveURL(search);
  });

  test("thread-e15: URLを直接開いたスレッドで見出しの戻るボタンを押すと、ホームに移動する", async ({
    page,
  }) => {
    const text = "thread-e15: 投稿";
    const { uri } = await post(text);
    await expect(async () => {
      await page.goto(threadPath(uri));
      await expect(
        page.getByRole("region", { name: "スレッド" }).getByText(text),
      ).toBeVisible({ timeout: 1000 });
    }).toPass();

    await page.getByRole("button", { name: "戻る" }).click();

    await expect(page).toHaveURL("/");
  });

  test("thread-e5: 返信への返信は1件ずつたどって並べる", async ({ page }) => {
    const target = await post("thread-e5: 投稿");
    const reply = await post("thread-e5: 返信", target);
    const nested = await post("thread-e5: 返信の返信", reply);
    await post("thread-e5: 返信の返信の返信A", nested);
    await post("thread-e5: 返信の返信の返信B", nested);
    const region = page.getByRole("region", { name: "スレッド" });

    await page.goto("/");
    await page.waitForURL("/");
    await expect(async () => {
      await page.goto(threadPath(nested.uri));
      await expect(
        region.getByText(/^thread-e5: 返信の返信の返信/),
      ).toHaveCount(2, { timeout: 1000 });
    }).toPass();
    await page.goto(threadPath(target.uri));

    await expect(region.getByText(/^thread-e5: /)).toHaveText([
      "thread-e5: 投稿",
      "thread-e5: 返信",
      "thread-e5: 返信の返信",
      /^thread-e5: 返信の返信の返信[AB]$/,
    ]);
  });

  test("thread-e16: スレッド主が非表示にした返信は、自分の返信を除いて表示しない", async ({
    page,
  }) => {
    const target = await post("thread-e16: 投稿");
    const reply = (text: string, parent: { uri: string; cid: string }) =>
      createRecord("bob.test", {
        $type: "app.bsky.feed.post",
        text,
        reply: { root: target, parent },
        createdAt: new Date().toISOString(),
      });
    const shown = await reply("thread-e16: 返信", target);
    const hidden = await reply("thread-e16: 非表示の返信", target);
    const hiddenNested = await reply("thread-e16: 非表示の返信の返信", shown);
    const own = await post("thread-e16: 自分の返信", target);
    const texts = page
      .getByRole("region", { name: "スレッド" })
      .getByText(/^thread-e16: /);
    const waitForCount = (count: number) =>
      expect(async () => {
        await page.goto(threadPath(target.uri));
        await expect(texts).toHaveCount(count, { timeout: 1000 });
      }).toPass();
    await page.goto("/");
    await page.waitForURL("/");
    await waitForCount(5);

    await putRecord("alice.test", {
      collection: "app.bsky.feed.threadgate",
      rkey: new AtUri(target.uri).rkey,
      record: {
        post: target.uri,
        hiddenReplies: [hidden.uri, hiddenNested.uri, own.uri],
        createdAt: new Date().toISOString(),
      },
    });
    await waitForCount(3);

    await expect(texts.filter({ hasText: "非表示" })).toHaveCount(0);
  });

  test.describe(() => {
    test.use({ timezoneId: "Pacific/Kiritimati" });

    test("thread-e6: 選んだ投稿の投稿日時はブラウザのタイムゾーンで表示する", async ({
      page,
    }) => {
      const text = "thread-e6: 投稿";
      const { uri } = await post(text);
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await openThread(page, { uri, text });

      const time = page
        .getByRole("region", { name: "スレッド" })
        .getByRole("article", { name: "選んだ投稿" })
        .locator("time");
      const createdAt = (await time.getAttribute("datetime")) ?? "";
      await expect(time).toHaveText(
        new Date(createdAt).toLocaleString("ja-JP", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Pacific/Kiritimati",
        }),
      );
      expect(errors.filter((e) => /hydrat/i.test(e))).toEqual([]);
    });
  });

  test("thread-e7: 返信ボタンから返信すると、再読み込みなしでスレッドに返信を表示する", async ({
    page,
  }) => {
    const target = await post("thread-e7: 投稿");

    await openThread(page, { uri: target.uri, text: "thread-e7: 投稿" });
    const thread = page.getByRole("region", { name: "スレッド" });
    await thread
      .getByRole("article", { name: "選んだ投稿" })
      .getByRole("button", { name: "返信" })
      .click();
    await page
      .getByRole("textbox", { name: "投稿内容" })
      .fill("thread-e7: 返信");
    await page
      .getByRole("main")
      .getByRole("button", { name: "返信", exact: true })
      .click();

    await expect(
      thread.getByRole("article").filter({ hasText: "thread-e7: 返信" }),
    ).toBeVisible();
  });

  test("thread-e8: スレッドから戻ると、開く前のスクロール位置に戻る", async ({
    page,
  }) => {
    for (let i = 1; i <= 10; i++) {
      await post(`thread-e8: 投稿${i}`);
    }
    const article = page
      .getByRole("article")
      .filter({ hasText: "thread-e8: 投稿1" })
      .filter({ hasNotText: "thread-e8: 投稿10" });
    await page.goto("/");
    await expect(async () => {
      await page.reload();
      await expect(article).toBeVisible({ timeout: 1000 });
    }).toPass();
    await article.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeGreaterThan(0);

    await article.getByRole("link", { name: "スレッドを開く" }).click();
    await expect(
      page
        .getByRole("region", { name: "スレッド" })
        .getByText("thread-e8: 投稿1"),
    ).toBeVisible();
    await page.getByRole("button", { name: "戻る" }).click();

    await expect(article).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
  });

  test("thread-e9: 選んだ投稿の下に自分のアイコン付きの「返信を書く」欄を置き、押すと返信の投稿欄を開く", async ({
    page,
  }) => {
    const target = await post("thread-e9: 投稿");

    await openThread(page, { uri: target.uri, text: "thread-e9: 投稿" });
    const thread = page.getByRole("region", { name: "スレッド" });
    await thread.getByRole("button", { name: "返信を書く" }).click();
    const main = page.getByRole("main");
    await expect(main.getByRole("article", { name: "返信先" })).toContainText(
      "thread-e9: 投稿",
    );
    await main
      .getByRole("textbox", { name: "投稿内容" })
      .fill("thread-e9: 返信");
    await main.getByRole("button", { name: "返信", exact: true }).click();

    await expect(
      thread.getByRole("article").filter({ hasText: "thread-e9: 返信" }),
    ).toBeVisible();
  });

  test("thread-e10: 選んだ投稿を削除すると、削除の完了を待たずにホームに戻る", async ({
    page,
  }) => {
    const target = await post("thread-e10: 投稿");

    await openThread(page, { uri: target.uri, text: "thread-e10: 投稿" });
    await page.route("**/api/posts", () => {});
    await page
      .getByRole("region", { name: "スレッド" })
      .getByRole("button", { name: "投稿のメニュー" })
      .click();
    await page.getByRole("button", { name: "削除" }).click(menuItemClick);
    await page
      .getByRole("dialog", { name: "投稿を削除" })
      .getByRole("button", { name: "削除" })
      .click();

    await page.waitForURL("/");
    await expect(page.getByText("thread-e10: 投稿")).toHaveCount(0);
  });

  test("thread-e11: スレッドの親投稿や返信を選ぶと、その投稿のスレッドを開く", async ({
    page,
  }) => {
    const parent = await post("thread-e11: 親");
    const target = await post("thread-e11: 投稿", parent);
    await post("thread-e11: 返信", target);

    await openThread(page, { uri: target.uri, text: "thread-e11: 返信" });
    const thread = page.getByRole("region", { name: "スレッド" });
    const focused = thread.getByRole("article", { name: "選んだ投稿" });
    for (const text of ["thread-e11: 親", "thread-e11: 返信"]) {
      await thread
        .getByRole("article")
        .filter({ hasText: text })
        .getByRole("link", { name: "スレッドを開く" })
        .click();
      await expect(focused).toContainText(text);
      await page.goBack();
      await expect(focused).toContainText("thread-e11: 投稿");
    }
  });

  test("thread-e13: 存在しない投稿のスレッドを開くと、再試行せずに「投稿が見つかりません」を表示する", async ({
    page,
  }) => {
    let requests = 0;
    await page.route("**/api/thread*", async (route) => {
      requests++;
      await route.continue();
    });

    await page.goto("/alice.test/post/3zzzzzzzzzzzz");

    await expect(page.getByText("投稿が見つかりません")).toBeVisible();
    await page.waitForTimeout(3000);
    expect(requests).toBe(1);
  });

  test("thread-e18: 読み込みに失敗したときは「エラーが発生しました」を表示する", async ({
    page,
  }) => {
    await page.route("**/api/thread?*", (route) =>
      route.fulfill({ status: 500 }),
    );

    await page.goto("/alice.test/post/3zzzzzzzzzzzz");

    await expect(
      page.getByRole("heading", { name: "エラーが発生しました" }),
    ).toBeVisible({ timeout: 20_000 });
  });

  test("thread-e14: PCでは、スクロールしても見出しは画面上部に残り、投稿やツイートの埋め込みより手前に表示する", async ({
    page,
  }) => {
    const root = await post("thread-e14: 起点");
    for (let i = 0; i < 12; i++) {
      await post(`thread-e14: 返信${i}`, root);
    }
    await openThread(page, { uri: root.uri, text: "thread-e14: 返信11" });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const header = page.getByRole("heading", { name: "スレッド" });
    await expect(header).toBeInViewport();
    const topmost = await header.evaluate((el) => {
      const { x, y } = el.getBoundingClientRect();
      return document.elementFromPoint(x + 1, y + 1)?.tagName;
    });
    expect(topmost).toBe("H1");
  });
});
