import { AtUri } from "@atproto/syntax";
import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from "@playwright/test";

import { noiseImage } from "../../helpers/images";
import { menuItemClick } from "../../helpers/menu";
import {
  createRecord,
  follow,
  PDS_URL,
  putRecord,
  resolveHandle,
  uploadBlob,
  uploadImage,
} from "../../helpers/pds";

const saveImages = async (page: Page, file: ReturnType<typeof noiseImage>) => {
  await putRecord("alice.test", {
    collection: "app.bsky.actor.profile",
    rkey: "self",
    record: { displayName: "Alice" },
  });
  await page.goto("/alice.test");
  await page
    .getByRole("main")
    .getByRole("button", { name: "プロフィールを編集" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("アイコン").setInputFiles(file);
  await dialog.getByLabel("バナー").setInputFiles(file);
  await dialog.getByRole("button", { name: "保存する" }).click();
  await expect(dialog).toBeHidden();
};

const getProfileImages = async (request: APIRequestContext) => {
  const did = await resolveHandle("alice.test");
  const res = await request.get(`${PDS_URL}/xrpc/com.atproto.repo.getRecord`, {
    params: { repo: did, collection: "app.bsky.actor.profile", rkey: "self" },
  });
  const {
    value: { avatar, banner },
  }: {
    value: Record<
      "avatar" | "banner",
      { size: number; ref: { $link: string } }
    >;
  } = await res.json();
  return { did, images: [avatar, banner] };
};

test.describe("プロフィール", () => {
  test("profile-e1: 左カラムの「プロフィール」から、自分のプロフィール（バナー、アイコン、名前、ハンドル、自己紹介、フォロー数、フォロワー数、投稿一覧）を表示する", async ({
    page,
  }) => {
    const text = `profile-e1の投稿 ${Date.now()}`;
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: {
        displayName: "Alice",
        description: "profile-e1の自己紹介",
        banner: await uploadImage("alice.test"),
      },
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    await page.goto("/");

    await page.getByRole("link", { name: "プロフィール" }).click();

    await expect(page).toHaveURL(/\/alice\.test$/);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "Alice" })).toBeVisible();
    await expect(main.getByText(/^@/).first()).toBeVisible();
    await expect(main.getByText(/^\d+ フォロー$/)).toBeVisible();
    await expect(main.getByText(/^\d+ フォロワー$/)).toBeVisible();
    await expect(async () => {
      await page.reload();
      await expect(main.getByText(text)).toBeVisible({ timeout: 1000 });
      await expect(main.getByText("profile-e1の自己紹介")).toBeVisible({
        timeout: 1000,
      });
      await expect(main.locator('img[src*="/img/banner/"]')).toBeAttached({
        timeout: 1000,
      });
    }).toPass();
  });

  test("profile-e2: フォローボタンでフォローし、もう一度押すと外す", async ({
    page,
  }) => {
    await follow("alice.test", "bob.test");
    const bob = await resolveHandle("bob.test");
    const isFollowing = async () => {
      const res = await fetch(
        `${PDS_URL}/xrpc/com.atproto.repo.listRecords?repo=alice.test&collection=app.bsky.graph.follow`,
      );
      return (await res.text()).includes(bob);
    };
    await page.goto(`/${bob}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(
        main.getByRole("button", { name: "フォロー中" }),
      ).toBeVisible({ timeout: 1000 });
    }).toPass();

    await main.getByRole("button", { name: "フォロー中" }).click();
    await expect(
      main.getByRole("button", { name: "フォロー", exact: true }),
    ).toBeVisible();
    await expect(
      main.getByRole("button", { name: "フォロー", exact: true }),
    ).not.toHaveAttribute("aria-disabled", "true");
    await expect.poll(isFollowing).toBe(false);

    await main.getByRole("button", { name: "フォロー", exact: true }).click();
    await expect(
      main.getByRole("button", { name: "フォロー中" }),
    ).toBeVisible();
    await expect.poll(isFollowing).toBe(true);
  });

  test("profile-e20: フォローに失敗すると、押す前の表示に戻す", async ({
    page,
  }) => {
    await page.goto("/carol.test");
    await page.route(/\/api\/follows/, (route) =>
      route.fulfill({ status: 500 }),
    );
    const failed = page.waitForResponse(/\/api\/follows/);
    const button = page
      .getByRole("main")
      .getByRole("button", { name: "フォロー", exact: true });

    await button.click();
    await failed;

    await expect(button).toBeVisible();
  });

  test("profile-e3: 「投稿」タブは他人へのリプライを除いた投稿を、「リプライ」タブはリプライを含めた投稿を表示する", async ({
    page,
  }) => {
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: `profile-e3の投稿 ${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    const parent = await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: `profile-e3の親 ${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    const reply = `profile-e3のリプライ ${Date.now()}`;
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: reply,
      reply: { root: parent, parent },
      createdAt: new Date().toISOString(),
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "リプライ" }).click();
      await expect(main.getByText(reply)).toBeVisible({ timeout: 1000 });
    }).toPass();

    await main.getByRole("tab", { name: "投稿" }).click();

    await expect(main.getByText(/^profile-e3の投稿/).first()).toBeVisible();
    await expect(main.getByText(reply)).toHaveCount(0);
  });

  test("profile-e17: 「リプライ」タブにはリポストを出さない", async ({
    page,
  }) => {
    const text = `profile-e17の投稿 ${Date.now()}`;
    const repostedText = `profile-e17のリポスト元 ${Date.now()}`;
    const subject = await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: repostedText,
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.repost",
      subject,
      createdAt: new Date().toISOString(),
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.getByText(repostedText)).toBeVisible({ timeout: 1000 });
    }).toPass();

    await main.getByRole("tab", { name: "リプライ" }).click();

    await expect(main.getByText(text)).toBeVisible();
    await expect(main.getByText(repostedText)).toHaveCount(0);
  });

  test("profile-e4: 「いいね」タブは、どのアカウントでも、そのアカウントがいいねした投稿を表示する", async ({
    page,
  }) => {
    await follow("alice.test", "bob.test");
    const text = `profile-e4の投稿 ${Date.now()}`;
    const subject = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    await createRecord("bob.test", {
      $type: "app.bsky.feed.like",
      subject,
      createdAt: new Date().toISOString(),
    });
    await page.goto("/bob.test");
    const main = page.getByRole("main");

    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "いいね" }).click();
      await expect(main.getByText(text)).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(page).toHaveURL("/bob.test");
  });

  test("profile-e5: 「メディア」タブは画像付きの投稿だけを表示する", async ({
    page,
  }) => {
    const image = `profile-e5の画像付き ${Date.now()}`;
    const text = `profile-e5のテキストのみ ${Date.now()}`;
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: image,
      embed: {
        $type: "app.bsky.embed.images",
        images: [{ image: await uploadImage("alice.test"), alt: "" }],
      },
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");

    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "メディア" }).click();
      await expect(main.getByText(image)).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(main.getByText(text)).toHaveCount(0);
  });

  test("profile-e11: 「動画」タブは動画付きの投稿だけを表示する", async ({
    page,
  }) => {
    const video = `profile-e11の動画付き ${Date.now()}`;
    const text = `profile-e11のテキストのみ ${Date.now()}`;
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: video,
      embed: {
        $type: "app.bsky.embed.video",
        video: await uploadBlob("alice.test", {
          body: new Uint8Array([0, 0, 0, 24]),
          contentType: "video/mp4",
        }),
        alt: video,
        aspectRatio: { width: 16, height: 9 },
      },
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    await page.route("https://video.bsky.app/watch/**/thumbnail.jpg", (route) =>
      route.fulfill({ status: 404 }),
    );
    await page.goto("/alice.test");
    const main = page.getByRole("main");

    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "動画" }).click();
      await expect(main.getByText(video)).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(main.getByText(text)).toHaveCount(0);
  });

  test("profile-e6: タイムラインとスレッドで投稿者のアイコンか名前を選ぶと、そのプロフィールに移動する", async ({
    page,
  }) => {
    const text = `profile-e6の投稿 ${Date.now()}`;
    const { uri } = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text,
      createdAt: new Date().toISOString(),
    });
    const article = page.getByRole("main").getByRole("article").filter({
      hasText: text,
    });
    await page.goto("/");
    await expect(async () => {
      await page.reload();
      await expect(article).toBeVisible({ timeout: 1000 });
    }).toPass();

    await article.locator('a[href="/alice.test"]').first().click();
    await expect(page).toHaveURL("/alice.test");

    await page.goto(`/alice.test/post/${new AtUri(uri).rkey}`);
    await page
      .getByRole("article", { name: "選んだ投稿" })
      .getByRole("link", { name: /@alice\.test/ })
      .click();
    await expect(page).toHaveURL("/alice.test");
  });

  test("profile-e8: 「投稿」タブは自分の投稿への自分のリプライを含め、タイムラインと同じく線で繋げる", async ({
    page,
  }) => {
    const root = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "profile-e8: 起点",
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "profile-e8: 返信",
      reply: { root, parent: root },
      createdAt: new Date().toISOString(),
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");

    await expect(async () => {
      await page.reload();
      await expect(main.getByText(/^profile-e8: /)).toHaveText(
        ["profile-e8: 起点", "profile-e8: 返信"],
        { timeout: 1000 },
      );
    }).toPass();
    await expect(
      main
        .getByRole("article")
        .filter({ hasText: "profile-e8: " })
        .getByTestId("thread-line"),
    ).toHaveCount(2);
  });

  test("profile-e12: 「投稿」タブの1ページ目は、ピン留めした投稿を「ピン留め」の表示付きで先頭に出し、元の位置には出さない", async ({
    page,
  }) => {
    const pinned = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "profile-e12: ピン留め",
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "profile-e12: 新しい投稿",
      createdAt: new Date().toISOString(),
    });
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: {
        displayName: "Alice",
        pinnedPost: pinned,
      },
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");

    await expect(async () => {
      await page.reload();
      await expect(main.getByText(/^profile-e12: /)).toHaveText(
        ["profile-e12: ピン留め", "profile-e12: 新しい投稿"],
        { timeout: 1000 },
      );
    }).toPass();
    await expect(
      main
        .getByRole("article")
        .filter({ hasText: "profile-e12: ピン留め" })
        .getByText("ピン留め", { exact: true }),
    ).toBeVisible();
  });

  test("profile-e9: 「リプライ」タブは、返信先の投稿が一覧にないとき、リプライの上に返信先を表示して線で繋げる", async ({
    page,
  }) => {
    const parentText = `profile-e9の親 ${Date.now()}`;
    const reply = `profile-e9のリプライ ${Date.now()}`;
    const parent = await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: parentText,
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: reply,
      reply: { root: parent, parent },
      createdAt: new Date().toISOString(),
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");

    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "リプライ" }).click();
      await expect(main.getByText(reply)).toBeVisible({ timeout: 1000 });
    }).toPass();

    await expect(main).toContainText(
      new RegExp(`${parentText}[\\s\\S]*${reply}`),
    );
  });

  test("profile-e10: 各タブは、一番下の2画面分手前までスクロールすると続きを読み込む", async ({
    page,
  }) => {
    for (let i = 1; i <= 25; i++) {
      await createRecord("alice.test", {
        $type: "app.bsky.feed.post",
        text: `profile-e10: 投稿${i}`,
        createdAt: new Date().toISOString(),
      });
    }
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    const oldestPost = main.getByText("profile-e10: 投稿1", { exact: true });
    await expect(async () => {
      await page.reload();
      await expect(main.getByText("profile-e10: 投稿25")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    await expect(oldestPost).toHaveCount(0);

    await page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight - window.innerHeight * 2.5),
    );

    await expect(oldestPost).toBeAttached();
  });

  test("profile-e13: 「…」メニューの「リンクをコピー」で、プロフィールのURLをコピーする", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/bob.test");
    await page
      .getByRole("main")
      .getByRole("button", { name: "その他" })
      .click();
    await page
      .getByRole("button", { name: "リンクをコピー", exact: true })
      .click(menuItemClick);

    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `${new URL(page.url()).origin}/bob.test`,
    );
  });

  test("profile-e14: 「…」メニューの「Blueskyのリンクをコピー」で、bsky.appのプロフィールのURLをコピーする", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/bob.test");
    await page
      .getByRole("main")
      .getByRole("button", { name: "その他" })
      .click();
    await page
      .getByRole("button", { name: "Blueskyのリンクをコピー" })
      .click(menuItemClick);

    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "https://bsky.app/profile/bob.test",
    );
  });
  test("profile-e15: 自分のプロフィールの「プロフィールを編集」から、名前と自己紹介を変更する", async ({
    page,
  }) => {
    const name = `profile-e15の名前 ${Date.now()}`;
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: {
        displayName: "Alice",
        banner: await uploadImage("alice.test"),
      },
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.locator('img[src*="/img/banner/"]')).toBeAttached({
        timeout: 1000,
      });
    }).toPass();

    await main.getByRole("button", { name: "プロフィールを編集" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("名前").fill(name);
    await dialog.getByLabel("自己紹介").fill(`${name}の自己紹介`);
    await dialog.getByRole("button", { name: "保存する" }).click();
    await expect(dialog).toBeHidden();

    await expect(async () => {
      await page.reload();
      await expect(main.getByRole("heading", { name })).toBeVisible({
        timeout: 1000,
      });
      await expect(main.getByText(`${name}の自己紹介`)).toBeVisible({
        timeout: 1000,
      });
      await expect(main.locator('img[src*="/img/banner/"]')).toBeAttached({
        timeout: 1000,
      });
    }).toPass();
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: { displayName: "Alice" },
    });
  });

  test("profile-e22: 自己紹介は、改行を1字と数えて256字まで入力したまま保存する", async ({
    page,
    request,
  }) => {
    const prefix = `profile-e22: ${Date.now()}\n1つ目の改行\n\n2つ目の改行\n`;
    const description = prefix.padEnd(256, "a");
    await page.goto("/alice.test");
    await page
      .getByRole("main")
      .getByRole("button", { name: "プロフィールを編集" })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("自己紹介").fill(description);
    await dialog.getByRole("button", { name: "保存する" }).click();
    await expect(dialog).toBeHidden();

    const res = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.getRecord`,
      {
        params: {
          repo: await resolveHandle("alice.test"),
          collection: "app.bsky.actor.profile",
          rkey: "self",
        },
      },
    );
    const { value }: { value: { description: string } } = await res.json();
    expect(value.description).toBe(description);
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: { displayName: "Alice" },
    });
  });

  test("profile-e21: プロフィールの編集に失敗すると、入力した内容を残したままエラーを表示する", async ({
    page,
  }) => {
    await page.goto("/alice.test");
    await page.route(/\/api\/my-profile/, (route) =>
      route.fulfill({ status: 500 }),
    );
    await page
      .getByRole("main")
      .getByRole("button", { name: "プロフィールを編集" })
      .click();
    const dialog = page.getByRole("dialog");
    const nameInput = dialog.getByRole("textbox", {
      name: "名前",
      exact: true,
    });
    await nameInput.fill("profile-e21の名前");
    await dialog.getByRole("button", { name: "保存する" }).click();

    await expect(
      dialog.getByText("プロフィールを保存できませんでした"),
    ).toBeVisible();
    await expect(nameInput).toHaveValue("profile-e21の名前");
  });

  test("profile-e16: 自分のプロフィールの「プロフィールを編集」から、アイコンとバナーをPNGかJPEGの画像に変更する", async ({
    page,
  }) => {
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: { displayName: "Alice" },
    });
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    const avatar = main.getByRole("button", { name: "アイコンを拡大" });
    const banner = main.getByRole("button", { name: "バナーを拡大" });
    await expect(async () => {
      await page.reload();
      await expect(avatar).toBeDisabled({ timeout: 1000 });
      await expect(banner).toBeHidden({ timeout: 1000 });
    }).toPass();

    await main.getByRole("button", { name: "プロフィールを編集" }).click();
    const dialog = page.getByRole("dialog");
    const png = {
      name: "a.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      ),
    };
    await dialog.getByLabel("アイコン").setInputFiles(png);
    await dialog.getByLabel("バナー").setInputFiles(png);
    await dialog.getByRole("button", { name: "保存する" }).click();
    await expect(dialog).toBeHidden();

    await expect(async () => {
      await page.reload();
      await expect(avatar).toBeEnabled({ timeout: 1000 });
      await expect(banner).toBeVisible({ timeout: 1000 });
    }).toPass();
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: { displayName: "Alice" },
    });
  });

  test("profile-e18: 1MBを超える画像も、1MB以下に縮めてアイコン・バナーにする", async ({
    page,
    request,
  }) => {
    const file = noiseImage(1500, "");
    expect(file.buffer.length).toBeGreaterThan(1_000_000);
    await saveImages(page, file);

    const { images } = await getProfileImages(request);
    for (const image of images) {
      expect(image.size).toBeLessThanOrEqual(1_000_000);
    }
  });

  test("profile-e19: アイコン・バナーの画像に含まれる位置情報などのメタデータは保存しない", async ({
    page,
    request,
  }) => {
    const metadata = "35.6586N 139.7454E";
    const file = noiseImage(10, metadata);
    expect(file.buffer.includes(metadata)).toBe(true);
    await saveImages(page, file);

    const { did, images } = await getProfileImages(request);
    for (const image of images) {
      const blob = await request.get(
        `${PDS_URL}/xrpc/com.atproto.sync.getBlob`,
        { params: { did, cid: image.ref.$link } },
      );
      expect(blob.ok()).toBe(true);
      expect((await blob.body()).includes(metadata)).toBe(false);
    }
  });
});
