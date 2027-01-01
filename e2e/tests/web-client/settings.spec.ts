import { expect, test } from "@playwright/test";

import { login } from "../../helpers/login";
import { registerAccount } from "../../helpers/pds";

test.use({
  channel: "chromium",
  launchOptions: { ignoreDefaultArgs: ["--disable-back-forward-cache"] },
});

test.describe("設定", () => {
  test("settings-e2: 「アカウント設定」はログインに使った認可サーバーの `/account` を新しいタブで開くリンクにする", async ({
    page,
  }) => {
    await page.goto("/settings");

    const link = page
      .getByRole("main")
      .getByRole("link", { name: "アカウント設定" });
    await expect(link).toHaveAttribute("href", "http://localhost:2583/account");
    await expect(link).toHaveAttribute("target", "_blank");
  });

  test("settings-e3: 確認ダイアログで「ログアウト」を押すと、ログイン画面に移動する", async ({
    page,
  }) => {
    await page.goto("/settings");

    await page.getByRole("button", { name: "ログアウト" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "ログアウト" })
      .click();

    await expect(page).toHaveURL("/login");
  });

  test("settings-e5: ログアウトしたあとに戻っても、ログイン画面のままにする", async ({
    page,
  }) => {
    await page.goto("/notifications");
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "設定" })
      .click();
    await page.route("**/api/**", (route) => route.abort());
    await page.getByRole("button", { name: "ログアウト" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "ログアウト" })
      .click();
    await expect(page).toHaveURL("/login");

    await page.goBack();

    await expect(page.getByRole("heading", { name: "設定" })).toBeHidden();
    await expect(page).toHaveURL("/login");
  });
});

test.describe("設定（管理者でないメンバー）", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("settings-e4: 確認ダイアログで「サーバー登録を解除」を押すと、サーバー登録を解除してログアウトし、ログイン画面に移動する", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage({
      storageState: ".auth/alice.json",
    });
    const response = await adminPage.request.post("/admin/api/invite-codes");
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const { code } = (await response.json()) as { code: string };
    await adminPage.close();
    await registerAccount("heidi.test", code);
    await login(page, { handle: "heidi.test" });

    await page.goto("/settings");
    await page.getByRole("button", { name: "登録を解除" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "サーバー登録を解除" })
      .click();

    await expect(page).toHaveURL("/login");
    await login(page, { handle: "heidi.test", url: "/register" });
    await expect(page.getByLabel("招待コード")).toBeVisible();
  });

  test("settings-e6: サーバー登録を解除すると、ほかの端末でもログアウトする", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage({
      storageState: ".auth/alice.json",
    });
    const response = await adminPage.request.post("/admin/api/invite-codes");
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const { code } = (await response.json()) as { code: string };
    await adminPage.close();
    await registerAccount("heidi.test", code);
    const otherContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const otherPage = await otherContext.newPage();
    await login(otherPage, { handle: "heidi.test" });
    await login(page, { handle: "heidi.test" });

    await page.goto("/settings");
    await page.getByRole("button", { name: "登録を解除" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "サーバー登録を解除" })
      .click();
    await expect(page).toHaveURL("/login");
    await otherPage.goto("/settings");

    await expect(otherPage).toHaveURL("/login");
    await expect(otherPage.getByLabel("Atmosphereアカウント")).toBeVisible();
    await otherContext.close();
  });
});

test.describe("設定（未ログイン）", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("settings-e1: ログインしていない場合、ログイン画面に移動する", async ({
    page,
  }) => {
    await page.goto("/settings");

    await expect(page).toHaveURL("/login");
  });
});
