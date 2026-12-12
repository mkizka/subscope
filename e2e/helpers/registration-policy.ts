import type { Page } from "@playwright/test";

import { login } from "./login";

export const setRegistrationPolicy = async (
  page: Page,
  {
    mode,
    maxMembers,
  }: { mode: "招待コード制" | "最大人数制" | "無制限"; maxMembers?: number },
) => {
  await login(page);
  await page.goto("/admin/settings");
  await page.getByLabel(new RegExp(mode)).check();
  if (maxMembers !== undefined) {
    await page.getByLabel("最大人数", { exact: true }).fill(String(maxMembers));
  }
  await page.getByRole("button", { name: "保存" }).click();
  await page.getByText("保存しました").waitFor();
};
