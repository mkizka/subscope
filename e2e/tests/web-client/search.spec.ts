import { expect, type Page, test } from "@playwright/test";

import {
  createRecord,
  createRecords,
  deleteRecords,
  putRecord,
} from "../../helpers/pds";

const post = (text: string, parent?: { uri: string; cid: string }) =>
  createRecord("alice.test", {
    $type: "app.bsky.feed.post",
    text,
    reply: parent && { root: parent, parent },
    createdAt: new Date().toISOString(),
  });

const searchPosts = async (
  page: Page,
  { q, text }: { q: string; text: string },
) => {
  const article = page.getByRole("article").filter({ hasText: text });
  await expect(async () => {
    await page.goto(`/search?${new URLSearchParams({ q })}`);
    await expect(article).toBeVisible({ timeout: 1000 });
  }).toPass();
  return article;
};

test.describe("検索", () => {
  test.beforeEach(async () => {
    await putRecord("alice.test", {
      collection: "app.bsky.actor.profile",
      rkey: "self",
      record: {
        displayName: "Alice",
        description: "Blueskyを使っています",
      },
    });
  });

  test("search-e1: ユーザータブでは、表示名かハンドルが検索語に部分一致するアカウントを一覧表示する", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "検索", exact: true }).click();
    await expect(page).toHaveURL("/search");

    const main = page.getByRole("main");
    await main.getByRole("tab", { name: "ユーザー" }).click();
    await main.getByRole("searchbox", { name: "検索語" }).fill("lic");
    await main.getByRole("button", { name: "検索" }).click();

    await expect(page).toHaveURL("/search?q=lic");
    const alice = main.getByRole("listitem").filter({ hasText: "Alice" });
    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "ユーザー" }).click();
      await expect(alice).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(alice.getByText("@alice.test")).toBeVisible();
    await expect(alice.getByText("Blueskyを使っています")).toBeVisible();
  });

  test("search-e2: 一覧のアカウントを選ぶと、そのアカウントのプロフィールに移動する", async ({
    page,
  }) => {
    const main = page.getByRole("main");
    const link = main.getByRole("link", { name: /^Alice/ });
    await expect(async () => {
      await page.goto("/search?q=alice");
      await main.getByRole("tab", { name: "ユーザー" }).click();
      await expect(link).toBeVisible({ timeout: 1000 });
    }).toPass();

    await link.click();

    await expect(page).toHaveURL("/alice.test");
    await expect(
      page
        .getByRole("main")
        .getByRole("heading", { name: "Alice", exact: true }),
    ).toBeVisible();
  });

  test("search-e3: 投稿タブでは、本文が検索語に部分一致する投稿をリプライを除いて新しい順に表示する", async ({
    page,
  }) => {
    const q = `search3-${Date.now()}`;
    const older = await post(`古い ${q} 投稿`);
    await post(`新しい ${q} 投稿`);
    await post(`返信 ${q}`, older);
    await searchPosts(page, { q, text: `新しい ${q} 投稿` });
    await page.goto("/search");

    await page.getByRole("searchbox", { name: "検索語" }).fill(q);
    await page.getByRole("button", { name: "検索" }).click();

    await expect(page).toHaveURL(`/search?q=${q}`);
    await expect(page.getByRole("main").getByRole("article")).toHaveText([
      new RegExp(`新しい ${q} 投稿`),
      new RegExp(`古い ${q} 投稿`),
    ]);
  });

  test("search-e4: 一番下までスクロールすると、続きの検索結果を読み込む", async ({
    page,
  }) => {
    const now = Date.now();
    const q = `search4-${now}`;
    const texts = Array.from({ length: 26 }, (_, i) => `${q} ${i + 1}件目`);
    const uris = await createRecords(
      "alice.test",
      texts.map((text, i) => ({
        $type: "app.bsky.feed.post",
        text,
        createdAt: new Date(now - i * 1000).toISOString(),
      })),
    );
    const bodies = page.getByRole("main").getByText(q);

    await expect(async () => {
      await page.goto(`/search?${new URLSearchParams({ q })}`);
      await expect(bodies).not.toHaveCount(0, { timeout: 1000 });
      await bodies.last().scrollIntoViewIfNeeded();
      await expect(bodies).toHaveText(texts, { timeout: 1000 });
    }).toPass();

    await deleteRecords("alice.test", uris);
  });
});
