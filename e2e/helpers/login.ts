import type { Page } from "@playwright/test";

export const authorize = async (page: Page) => {
  await page.getByRole("textbox", { name: "Password" }).fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Authorize" }).click();
};

export const login = async (
  page: Page,
  {
    handle = "alice.test",
    url = "/",
    readonly = false,
  }: { handle?: string; url?: string; readonly?: boolean } = {},
) => {
  await page.goto("/login");
  if (new URL(page.url()).pathname !== "/login") return;
  const loginTab = page.getByRole("tab", { name: "ログイン" });
  const hasTabs = await loginTab.isVisible();
  if (hasTabs) await loginTab.click();
  await page.getByLabel("ハンドル").fill(handle);
  if (readonly) await page.getByLabel("閲覧のみでログイン").check();
  await page.getByRole("button", { name: "ログイン" }).click();
  await authorize(page);
  await page.waitForURL(url);
};

export const register = async (
  page: Page,
  { handle, code }: { handle: string; code?: string },
) => {
  await page.goto("/login");
  await page.getByLabel("ハンドル").fill(handle);
  if (code) await page.getByLabel("招待コード").fill(code);
  await page.getByRole("button", { name: "新規登録" }).click();
  await authorize(page);
};
