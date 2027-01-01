import { AtUri } from "@atproto/syntax";
import { expect, test } from "@playwright/test";

import { createRecord } from "../../helpers/pds";

test.describe("エラー", () => {
  test("error-e1: 存在しないページでは「ページが見つかりません」と404を表示する", async ({
    page,
  }) => {
    for (const url of [
      "/not-found-page",
      "/alice.test/not-found",
      "/alice.test/post/abc/not-found",
      "/wp-content/plugins/not-found/readme.txt",
    ]) {
      const response = await page.goto(url);

      expect(response?.status()).toBe(404);
      await expect(
        page.getByRole("heading", { name: "ページが見つかりません" }),
      ).toBeVisible();
      await expect(page.getByText("404", { exact: true })).toBeVisible();
    }
  });

  test("error-e2: 存在しないアカウントのプロフィールでは「ページが見つかりません」と404を表示する", async ({
    page,
  }) => {
    await page.goto("/not-found.test");

    await expect(
      page.getByRole("heading", { name: "ページが見つかりません" }),
    ).toBeVisible();
    await expect(page.getByText("404", { exact: true })).toBeVisible();
  });

  test("error-e3: 存在しないアカウントのフォロー・フォロワーでは「ページが見つかりません」と404を表示する", async ({
    page,
  }) => {
    for (const url of [
      "/not-found.test/follows",
      "/not-found.test/followers",
    ]) {
      await page.goto(url);

      await expect(
        page.getByRole("heading", { name: "ページが見つかりません" }),
      ).toBeVisible();
      await expect(page.getByText("404", { exact: true })).toBeVisible();
    }
  });

  test("error-e4: 存在しないリストでは「ページが見つかりません」と404を表示する", async ({
    page,
  }) => {
    await page.goto("/alice.test/lists/notfound");

    await expect(
      page.getByRole("heading", { name: "ページが見つかりません" }),
    ).toBeVisible();
    await expect(page.getByText("404", { exact: true })).toBeVisible();
  });

  test("error-e7: URLが正しくない引用・リポスト・いいね一覧では「ページが見つかりません」と404を表示する", async ({
    page,
  }) => {
    for (const path of ["quotes", "reposted-by", "liked-by"]) {
      await page.goto(`/alice.test/post/not!found/${path}`);

      await expect(
        page.getByRole("heading", { name: "ページが見つかりません" }),
      ).toBeVisible();
      await expect(page.getByText("404", { exact: true })).toBeVisible();
    }
  });

  test("error-e8: 存在しない投稿への返信・引用では「ページが見つかりません」と404を表示する", async ({
    page,
  }) => {
    for (const type of ["reply", "quote"]) {
      await page.goto(
        `/compose?${type}=at://alice.test/app.bsky.feed.post/3zzzzzzzzzzzz`,
      );

      await expect(
        page.getByRole("heading", { name: "ページが見つかりません" }),
      ).toBeVisible();
      await expect(page.getByText("404", { exact: true })).toBeVisible();
    }
  });

  test("error-e5: 表示したあとの読み込み直しに失敗しても、表示していた内容を残す", async ({
    page,
  }) => {
    const text = `error-e5: ${Date.now()}`;
    const { uri } = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    await page.clock.install();

    for (const { path, api } of [
      { path: "/", api: "**/api/timeline*" },
      {
        path: `/alice.test/post/${new AtUri(uri).rkey}`,
        api: "**/api/thread?*",
      },
    ]) {
      await expect(async () => {
        await page.goto(path);
        await expect(page.getByText(text)).toBeVisible({ timeout: 1000 });
      }).toPass();
      let failures = 0;
      await page.route(api, async (route) => {
        failures++;
        await route.fulfill({ status: 500 });
      });

      await expect(async () => {
        await page.clock.fastForward(30_000);
        await page.evaluate(() =>
          window.dispatchEvent(new Event("visibilitychange")),
        );
        expect(failures).toBeGreaterThan(1);
      }).toPass({ timeout: 20_000 });

      await expect(page.getByText(text)).toBeVisible();
    }
  });

  test("error-e6: 最初の読み込みに失敗したときは、再試行せずに「エラーが発生しました」を表示する", async ({
    page,
  }) => {
    for (const { path, api } of [
      { path: "/notifications", api: "**/api/notifications?*" },
      { path: "/admin/server-members", api: "**/admin/api/server-members?*" },
      {
        path: "/compose?reply=at://alice.test/app.bsky.feed.post/3zzzzzzzzzzzz",
        api: "**/api/thread?*",
      },
    ]) {
      let requests = 0;
      await page.route(api, async (route) => {
        requests++;
        await route.fulfill({ status: 500 });
      });

      await page.goto(path);

      await expect(
        page.getByRole("heading", { name: "エラーが発生しました" }),
      ).toBeVisible();
      expect(requests).toBe(1);
    }
  });
});
