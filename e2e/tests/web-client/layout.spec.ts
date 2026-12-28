import { expect, test } from "@playwright/test";

import { createRecord } from "../../helpers/pds";

test.describe("レイアウト", () => {
  test("layout-e7: 検索画面の検索欄に入力すると合うアカウントの候補を出し、候補を選ぶとそのプロフィールに移動する", async ({
    page,
  }) => {
    const main = page.getByRole("main");
    const link = main.getByRole("link", { name: /alice\.test/ });
    await expect(async () => {
      await page.goto("/search");
      await main.getByRole("searchbox", { name: "検索語" }).fill("alice");
      await expect(link).toBeVisible({ timeout: 1000 });
    }).toPass();
    await link.click();

    await expect(page).toHaveURL("/alice.test");
  });

  test("layout-e8: PCでは、左カラムと選んだ画面をまとめて画面の左右中央に置く", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");

    const nav = await page
      .getByRole("complementary")
      .getByRole("navigation")
      .boundingBox();
    const main = await page.getByRole("main").boundingBox();
    const pageWidth = await page.evaluate(() => document.body.clientWidth);
    const right = (main?.x ?? 0) + (main?.width ?? 0);
    expect(nav?.x).toBeGreaterThan(0);
    expect(pageWidth - right).toBeCloseTo(nav?.x ?? 0, 0);
  });

  test("layout-e2: ページの読み込み中は、画面上部にプログレスバーを表示する", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForFunction(() => "__TANSTACK_QUERY_CLIENT__" in window);
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/admin/server-members.data*", async (route) => {
      await released;
      await route.continue();
    });

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "アカウント管理" })
      .click();

    const progress = page.getByRole("progressbar", { name: "読み込み中" });
    await expect(progress).toBeVisible();
    release();
    await expect(progress).toBeHidden();
  });
});

test.describe("レイアウト（モバイル）", () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test("layout-e6: モバイルでは、どの画面でも、下にスクロールするとヘッダーを隠し、上にスクロールすると再び表示する", async ({
    page,
  }) => {
    for (const { path, header } of [
      { path: "/", header: page.getByRole("tab", { name: "フォロー中" }) },
      {
        path: "/server",
        header: page.getByRole("heading", { name: "サーバー情報" }),
      },
    ]) {
      await page.goto(path);
      await page.waitForFunction(() => "__TANSTACK_QUERY_CLIENT__" in window);
      await page.addStyleTag({ content: "main { min-height: 3000px }" });

      await page.evaluate(() => window.scrollTo(0, 1000));
      await expect(header).not.toBeInViewport();

      await page.evaluate(() => window.scrollTo(0, 900));
      await expect(header).toBeInViewport();
    }
  });

  test("cache-e1: 一度表示した画面に戻ると、読み込み直しを待たずに前回の内容を表示する", async ({
    page,
  }) => {
    const q = `cache1-${Date.now()}`;
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: q,
      createdAt: new Date().toISOString(),
    });
    const post = page
      .getByRole("main")
      .getByRole("article")
      .filter({ hasText: q });
    await expect(async () => {
      await page.goto(`/search?q=${q}`);
      await expect(post).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "通知", exact: true })
      .click();
    await expect(page).toHaveURL("/notifications");
    await page.route("**/api/search*", () => {});

    await page.goBack();

    await expect(post).toBeVisible();
  });
});
