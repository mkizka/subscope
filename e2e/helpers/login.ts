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
  await page.getByLabel("Atmosphereアカウント").fill(handle);
  if (readonly) await page.getByLabel("閲覧のみでログイン").check();
  await page.getByRole("button", { name: "ログイン" }).click();
  await authorize(page);
  await page.waitForURL(url);
};
