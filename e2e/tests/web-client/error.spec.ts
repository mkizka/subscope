import { expect, test } from "@playwright/test";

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
});
