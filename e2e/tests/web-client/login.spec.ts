import { createHmac } from "node:crypto";

import { type Browser, expect, test } from "@playwright/test";

import { authorize, login } from "../../helpers/login";
import { setRegistrationPolicy } from "../../helpers/registration-policy";

const createInviteCode = async (browser: Browser) => {
  const adminPage = await browser.newPage();
  await login(adminPage);
  const response = await adminPage.request.post("/admin/api/invite-codes");
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const { code } = (await response.json()) as { code: string };
  await adminPage.close();
  return code;
};

const atPassportCallbackParams = (username: string) =>
  `username=${username}&did=did:plc:example&pdsurl=https://pds.example.com`;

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

  test("login-e3: メンバーでないアカウントでログインすると、サーバー登録画面で招待コードの入力を求める", async ({
    page,
  }) => {
    await login(page, { handle: "bob.test", url: "/register" });

    await expect(page.getByLabel("招待コード")).toBeVisible();
  });

  test("login-e12: メンバーでないアカウントでログインしたまま他の画面を開くと、サーバー登録画面に移動して招待コードの入力を求める", async ({
    page,
  }) => {
    await login(page, { handle: "bob.test", url: "/register" });

    await page.goto("/notifications");

    await expect(page).toHaveURL("/register");
    await expect(page.getByLabel("招待コード")).toBeVisible();
  });

  test("login-e4: 無効な招待コードを入力すると「招待コードが無効または期限切れです」と出す", async ({
    page,
  }) => {
    await login(page, { handle: "bob.test", url: "/register" });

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
    const code = await createInviteCode(browser);
    await login(page, { handle: "bob.test", url: "/register" });

    await page.getByLabel("招待コード").fill(code);
    await page.getByRole("button", { name: "登録する" }).click();

    await page.waitForURL("/");
    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("login-e24: ログインしていないときにサーバー登録画面を開くと、ログイン画面に移動する", async ({
    page,
  }) => {
    await page.goto("/register");

    await expect(page).toHaveURL("/login");
  });

  test("login-e25: メンバーがサーバー登録画面を開くと、タイムラインに移動する", async ({
    page,
  }) => {
    await login(page);

    await page.goto("/register");

    await expect(page).toHaveURL("/");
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

  test("login-e23: 画面を開いている間にログインが切れると、次に別の画面を開いたときにログイン画面に移動する", async ({
    page,
    context,
  }) => {
    await login(page);
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");
    await context.clearCookies();

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "通知", exact: true })
      .click();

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
      `/login/atpassport/callback?${atPassportCallbackParams("alice.test")}&atpstate=${atpstate}`,
    );

    await expect(page.getByRole("textbox", { name: "Password" })).toBeVisible();
  });

  test("login-e10: @passportからの戻りが自分の始めたものでなければ、ログイン画面に戻す", async ({
    page,
  }) => {
    await page.request.get("/login/atpassport", { maxRedirects: 0 });

    await page.goto(
      `/login/atpassport/callback?${atPassportCallbackParams("alice.test")}&atpstate=forged`,
    );

    await expect(page).toHaveURL("/login");
  });

  test("login-e26: @passportでキャンセルすると、ログイン画面に戻す", async ({
    page,
  }) => {
    const start = await page.request.get("/login/atpassport", {
      maxRedirects: 0,
    });
    const atpstate = new URL(
      start.headers()["location"] ?? "",
    ).searchParams.get("atpstate");

    await page.goto(
      `/login/atpassport/callback?error=access_denied&atpstate=${atpstate}`,
    );

    await expect(page).toHaveURL("/login");
  });

  test("login-e16: 「閲覧のみで使う」を選ぶと、書き込みの権限を要求せずにログインする", async ({
    page,
    browser,
  }) => {
    const code = await createInviteCode(browser);
    await login(page, {
      handle: "carol.test",
      url: "/register",
      readonly: true,
    });
    await page.getByLabel("招待コード").fill(code);
    await page.getByRole("button", { name: "登録する" }).click();
    await page.waitForURL("/");

    const response = await page.request.post("/api/posts", {
      form: { text: "閲覧のみの投稿" },
    });

    expect(response.status()).toBe(500);
  });

  test("login-e17: 「閲覧のみで使う」を選んで@passportでログインしても、書き込みの権限を要求しない", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("閲覧のみで使う").check();
    const href = await page
      .getByRole("link", { name: "@passport" })
      .getAttribute("href");
    const start = await page.request.get(href ?? "", { maxRedirects: 0 });
    const atpstate = new URL(
      start.headers()["location"] ?? "",
    ).searchParams.get("atpstate");

    await page.goto(
      `/login/atpassport/callback?${atPassportCallbackParams("carol.test")}&atpstate=${atpstate}`,
    );
    await authorize(page);
    await page.waitForURL("/");

    await page.goto("/settings");
    await expect(page.getByRole("button", { name: "許可する" })).toBeVisible();
  });

  test("login-e21: Blueskyのボタンを押すと、ハンドルを入力せずにBlueskyの認可画面に移動する", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByRole("link", { name: "Bluesky" }).click();

    await page.waitForURL(/\/oauth\/authorize/);
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  test("login-e22: 「閲覧のみで使う」を選んでBlueskyのボタンでログインしても、書き込みの権限を要求しない", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("閲覧のみで使う").check();
    await page.getByRole("link", { name: "Bluesky" }).click();
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("textbox", { name: "Username" }).fill("carol.test");
    await authorize(page);
    await page.waitForURL("/");

    await page.goto("/settings");
    await expect(page.getByRole("button", { name: "許可する" })).toBeVisible();
  });

  test("login-e18: 存在しないハンドルでログインすると、ログイン画面で失敗を伝える", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Atmosphereアカウント").fill("nobody.test");

    await page.getByRole("button", { name: "ログイン" }).click();

    await expect(page.getByRole("alert")).toHaveText(
      "ログインできませんでした。ハンドルを確認して、もう一度お試しください",
    );
  });

  test("login-e19: 認可画面でキャンセルすると、ログイン画面で失敗を伝える", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Atmosphereアカウント").fill("carol.test");
    await page.getByRole("button", { name: "ログイン" }).click();
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await page.getByRole("button", { name: "Deny access" }).click();

    await expect(page.getByRole("alert")).toHaveText(
      "ログインできませんでした。ハンドルを確認して、もう一度お試しください",
    );
  });
});

test.describe("書き込みの許可", () => {
  test("writePermission-e2: 認可画面でキャンセルすると、閲覧のみのまま元の画面に戻る", async ({
    page,
  }) => {
    await login(page, { handle: "carol.test", readonly: true });
    await page.goto("/notifications");
    await page.getByRole("link", { name: "新規投稿" }).click();
    await page.getByRole("button", { name: "許可する" }).click();
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await page.getByRole("button", { name: "Deny access" }).click();

    await page.waitForURL("/notifications");
    await page.getByRole("link", { name: "新規投稿" }).click();
    await expect(
      page.getByRole("dialog", { name: "書き込みの許可が必要です" }),
    ).toBeVisible();
  });

  test("writePermission-e1: ダイアログで「許可する」を押して認可すると、元の画面に戻って書き込めるようになる", async ({
    page,
  }) => {
    await login(page, { handle: "carol.test", readonly: true });
    await page.goto("/notifications");
    await page.getByRole("link", { name: "新規投稿" }).click();

    await page.getByRole("button", { name: "許可する" }).click();
    await authorize(page);

    await page.waitForURL("/notifications");
    const response = await page.request.post("/api/posts", {
      form: { text: "許可したあとの投稿" },
    });
    expect(response.status()).toBe(200);
  });
});

test.describe("招待コード制でないときのログイン", () => {
  test.afterEach(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await setRegistrationPolicy(adminPage, { mode: "招待コード制" });
    await adminPage.close();
  });

  test("login-e20: 招待コード制でないサーバーでは、メンバーでないアカウントでログインすると、確認せずにメンバーとして登録してタイムラインに移動する", async ({
    page,
    browser,
  }) => {
    const adminPage = await browser.newPage();
    await setRegistrationPolicy(adminPage, { mode: "無制限" });
    await adminPage.close();

    await login(page, { handle: "judy.test" });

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

    await login(page, { handle: "erin.test", url: "/register" });

    await expect(
      page.getByText("定員に達したため、このサーバーには登録できません"),
    ).toBeVisible();
  });
});
