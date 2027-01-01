import { AtUri } from "@atproto/syntax";
import { expect, test } from "@playwright/test";

import { createRecord, resolveHandle } from "../../helpers/pds";

test.describe("引用投稿", () => {
  test("quote-e1: 引用されている投稿をタップすると、そのスレッドを開く", async ({
    page,
  }) => {
    const quoted = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "quote-e1: 引用される投稿",
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "quote-e1: 引用した投稿",
      embed: { $type: "app.bsky.embed.record", record: quoted },
      createdAt: new Date().toISOString(),
    });

    await page.goto("/");
    const link = page
      .getByRole("article")
      .filter({ hasText: "quote-e1: 引用した投稿" })
      .getByRole("link", { name: "引用された投稿のスレッドを開く" });
    await expect(async () => {
      await page.reload();
      await expect(link).toBeVisible({ timeout: 1000 });
    }).toPass();
    await link.click();

    await expect(page).toHaveURL(
      `/alice.test/post/${new AtUri(quoted.uri).rkey}`,
    );
    await expect(page.getByLabel("選んだ投稿")).toContainText(
      "quote-e1: 引用される投稿",
    );
  });

  test("quote-e2: リストやスターターパックの引用は、Blueskyのページを新しいタブで開くカードで表示する", async ({
    page,
  }) => {
    const bob = await resolveHandle("bob.test");
    const list = await createRecord("alice.test", {
      $type: "app.bsky.graph.list",
      name: "quote-e2のリスト",
      purpose: "app.bsky.graph.defs#curatelist",
      createdAt: new Date().toISOString(),
    });
    const quotes = [
      { text: "quote-e2: 保存済みリストの引用", uri: list.uri },
      {
        text: "quote-e2: 未保存リストの引用",
        uri: AtUri.make(bob, "app.bsky.graph.list", "abc").toString(),
      },
      {
        text: "quote-e2: スターターパックの引用",
        uri: AtUri.make(bob, "app.bsky.graph.starterpack", "abc").toString(),
      },
    ];
    for (const { text, uri } of quotes) {
      await createRecord("alice.test", {
        $type: "app.bsky.feed.post",
        text,
        embed: {
          $type: "app.bsky.embed.record",
          record: { uri, cid: list.cid },
        },
        createdAt: new Date().toISOString(),
      });
    }

    await page.goto("/");
    const cardOf = (text: string, name: RegExp) =>
      page
        .getByRole("article")
        .filter({ hasText: text })
        .getByRole("link", { name });
    const savedList = cardOf(
      "quote-e2: 保存済みリストの引用",
      /リスト「quote-e2のリスト」/,
    );
    const unsavedList = cardOf("quote-e2: 未保存リストの引用", /リスト/);
    const starterPack = cardOf(
      "quote-e2: スターターパックの引用",
      /スターターパック/,
    );
    await expect(async () => {
      await page.reload();
      await expect(savedList).toBeVisible({ timeout: 1000 });
      await expect(starterPack).toBeVisible({ timeout: 1000 });
    }).toPass();

    const { host, rkey } = new AtUri(list.uri);
    await expect(savedList).toHaveAttribute(
      "href",
      `https://bsky.app/profile/${host}/lists/${rkey}`,
    );
    await expect(savedList).toHaveAttribute("target", "_blank");
    await expect(unsavedList).toHaveAttribute(
      "href",
      `https://bsky.app/profile/${bob}/lists/abc`,
    );
    await expect(starterPack).toHaveAttribute(
      "href",
      `https://bsky.app/starter-pack/${bob}/abc`,
    );
    await expect(starterPack).toHaveAttribute("target", "_blank");
  });
});

test.describe("引用一覧", () => {
  test("quotes-e1: 選んだ投稿に引用があるときは「N 引用」を表示し、押すと引用一覧を開く", async ({
    page,
  }) => {
    const quoted = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "quotes-e1: 引用される投稿",
      createdAt: new Date().toISOString(),
    });
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "quotes-e1: 引用した投稿",
      embed: { $type: "app.bsky.embed.record", record: quoted },
      createdAt: new Date().toISOString(),
    });
    const rkey = new AtUri(quoted.uri).rkey;

    await page.goto("/");
    const link = page.getByRole("link", { name: "1 引用" });
    await expect(async () => {
      await page.goto(`/alice.test/post/${rkey}`);
      await expect(link).toBeVisible({ timeout: 1000 });
    }).toPass();
    await link.click();

    await expect(page).toHaveURL(`/alice.test/post/${rkey}/quotes`);
    await expect(
      page.getByRole("region", { name: "引用" }).getByRole("article"),
    ).toContainText("quotes-e1: 引用した投稿");
  });

  test("quotes-e2: 引用した投稿を新しい順に並べる", async ({ page }) => {
    const quoted = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "quotes-e2: 引用される投稿",
      createdAt: new Date().toISOString(),
    });
    for (const n of [1, 2]) {
      await createRecord("alice.test", {
        $type: "app.bsky.feed.post",
        text: `quotes-e2: 引用${n}`,
        embed: { $type: "app.bsky.embed.record", record: quoted },
        createdAt: new Date().toISOString(),
      });
    }

    await page.goto("/");
    const articles = page
      .getByRole("region", { name: "引用" })
      .getByRole("article");
    await expect(async () => {
      await page.goto(`/alice.test/post/${new AtUri(quoted.uri).rkey}/quotes`);
      await expect(articles).toHaveCount(2, { timeout: 1000 });
    }).toPass();

    await expect(articles.getByText(/^quotes-e2: 引用\d$/)).toHaveText([
      "quotes-e2: 引用2",
      "quotes-e2: 引用1",
    ]);
  });
});
