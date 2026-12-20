import { createHmac } from "node:crypto";

import { expect, test } from "@playwright/test";

import { login, register } from "../../helpers/login";
import { setRegistrationPolicy } from "../../helpers/registration-policy";

test.describe("ログイン", () => {
  test("login-e15: 管理者がまだいないサーバーでは、ログインしていないときにトップページを開くとログイン画面に移動する", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveURL("/login");
    await expect(
      page.getByText(
        "最初にログインしたアカウントがこのサーバーの管理者になります",
      ),
    ).toBeVisible();
  });

  test("login-e1: 最初にログインしたアカウントを管理者として登録する", async ({
    page,
  }) => {
    await login(page);

    await expect(
      page
        .getByRole("navigation")
        .getByRole("link", { name: "アカウント管理" }),
    ).toBeVisible();
  });

  test("login-e11: 「ログイン」「新規登録」のタブを切り替えても、URLは変えない", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByRole("tab", { name: "新規登録" }).click();

    await expect(page.getByLabel("招待コード")).toBeVisible();
    await expect(page).toHaveURL("/login");
  });

  test("login-e3: メンバーでないアカウントでログインすると、ログイン画面で招待コードの入力を求める", async ({
    page,
  }) => {
    await login(page, { handle: "bob.test", url: "/login" });

    await expect(page.getByLabel("招待コード")).toBeVisible();
  });

  test("login-e12: メンバーでないアカウントでログインしたまま他の画面を開くと、ログイン画面に移動して招待コードの入力を求める", async ({
    page,
  }) => {
    await login(page, { handle: "bob.test", url: "/login" });

    await page.goto("/notifications");

    await expect(page).toHaveURL("/login");
    await expect(page.getByLabel("招待コード")).toBeVisible();
  });

  test("login-e4: 無効な招待コードを入力すると「招待コードが無効または期限切れです」と出す", async ({
    page,
  }) => {
    await login(page, { handle: "bob.test", url: "/login" });

    await page.getByLabel("招待コード").fill("invalid-code");
    await page.getByRole("button", { name: "登録する" }).click();

    await expect(page.getByRole("alert")).toHaveText(
      "招待コードが無効または期限切れです",
    );
  });

  test("login-e5: 有効な招待コードを入力すると、メンバーとして登録してタイムラインに移動する", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage();
    await login(adminPage);
    const response = await adminPage.request.post("/admin/api/invite-codes");
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const { code } = (await response.json()) as { code: string };
    await adminPage.close();
    await login(page, { handle: "bob.test", url: "/login" });

    await page.getByLabel("招待コード").fill(code);
    await page.getByRole("button", { name: "登録する" }).click();

    await page.waitForURL("/");
    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("login-e6: 「新規登録」タブで有効な招待コードを入力してログインすると、メンバーとして登録してタイムラインに移動する", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage();
    await login(adminPage);
    const response = await adminPage.request.post("/admin/api/invite-codes");
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const { code } = (await response.json()) as { code: string };
    await adminPage.close();

    await register(page, { handle: "carol.test", code });

    await page.waitForURL("/");
    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("login-e7: 「新規登録」タブで無効な招待コードを入力してログインすると、招待コードの入力画面に戻って「招待コードが無効または期限切れです」と出す", async ({
    page,
  }) => {
    await register(page, { handle: "erin.test", code: "invalid-code" });

    await page.waitForURL("/login?error=invalid_invite_code");
    await expect(page.getByRole("alert")).toHaveText(
      "招待コードが無効または期限切れです",
    );
  });

  test("login-e8: ログイン後にOAuthで要求する権限が変わった場合、ログイン画面に移動する", async ({
    page,
    context,
  }) => {
    await login(page);
    const secret = "9k+IXwNgwmTlwte3xCOm+iy1qhUkKku7+wUpveFPe9y2";
    const cookie = (await context.cookies()).find(
      (c) => c.name === "subscope_session",
    );
    if (!cookie) throw new Error("session cookie not found");
    const signed = decodeURIComponent(cookie.value);
    const data: unknown = JSON.parse(
      atob(signed.slice(0, signed.lastIndexOf("."))),
    );
    const value = btoa(
      JSON.stringify(Object.assign({}, data, { scope: "atproto" })),
    );
    const signature = createHmac("sha256", secret)
      .update(value)
      .digest("base64")
      .replace(/=+$/, "");
    await context.addCookies([
      { ...cookie, value: encodeURIComponent(`${value}.${signature}`) },
    ]);

    await page.goto("/settings");

    await expect(page).toHaveURL("/login");
  });

  test("login-e9: @passportから戻ってきたハンドルでOAuthログインを始める", async ({
    page,
  }) => {
    const start = await page.request.get("/login/atpassport", {
      maxRedirects: 0,
    });
    const atpstate = new URL(
      start.headers()["location"] ?? "",
    ).searchParams.get("atpstate");

    await page.goto(
      `/login/atpassport/callback?username=alice.test&atpstate=${atpstate}`,
    );

    await expect(page.getByRole("textbox", { name: "Password" })).toBeVisible();
  });

  test("login-e10: @passportからの戻りが自分の始めたものでなければ、ログイン画面に戻す", async ({
    page,
  }) => {
    await page.request.get("/login/atpassport", { maxRedirects: 0 });

    await page.goto(
      "/login/atpassport/callback?username=alice.test&atpstate=forged",
    );

    await expect(page).toHaveURL("/login");
  });
});

test.describe("招待コード制でないときのログイン", () => {
  test.afterEach(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await setRegistrationPolicy(adminPage, { mode: "招待コード制" });
    await adminPage.close();
  });

  test("login-e13: 招待コード制でないサーバーでは、メンバーでないアカウントでログインすると、確認せずにメンバーとして登録してタイムラインに移動する", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage();
    await setRegistrationPolicy(adminPage, { mode: "無制限" });
    await adminPage.close();

    await login(page, { handle: "frank.test" });

    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("login-e14: 最大人数に達したサーバーでは、メンバーでないアカウントでログインすると「定員に達したため、このサーバーには登録できません」と出す", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage();
    await setRegistrationPolicy(adminPage, {
      mode: "最大人数制",
      maxMembers: 1,
    });
    await adminPage.close();

    await login(page, { handle: "erin.test", url: "/login" });

    await expect(
      page.getByText("定員に達したため、このサーバーには登録できません"),
    ).toBeVisible();
  });
});
