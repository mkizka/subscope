import { AtUri } from "@atproto/syntax";
import { expect, test } from "@playwright/test";

import { menuItemClick } from "../../helpers/menu";
import {
  createRecord,
  createRecords,
  deleteRecords,
  follow,
  PDS_URL,
  resolveHandle,
} from "../../helpers/pds";

const createEmptyList = async (name: string) => {
  await follow("alice.test", "bob.test");
  return createRecord("alice.test", {
    $type: "app.bsky.graph.list",
    purpose: "app.bsky.graph.defs#curatelist",
    name,
    description: `${name}の説明`,
    createdAt: new Date().toISOString(),
  });
};

const createList = async (name: string) => {
  const bob = await resolveHandle("bob.test");
  const list = await createEmptyList(name);
  await createRecord("alice.test", {
    $type: "app.bsky.graph.listitem",
    subject: bob,
    list: list.uri,
    createdAt: new Date().toISOString(),
  });
  return new AtUri(list.uri).rkey;
};

test.describe("リスト", () => {
  test("list-e1: プロフィールの「リスト」タブに、そのアカウントが作ったリスト（名前、説明）を一覧表示する", async ({
    page,
  }) => {
    const name = `list-e1のリスト ${Date.now()}`;
    await createList(name);
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "リスト" }).click();
      await expect(main.getByText(name, { exact: true })).toBeVisible({
        timeout: 1000,
      });
      await expect(main.getByText(`${name}の説明`)).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
  });

  test("list-e2: リストを選ぶと、ヘッダー（戻るボタン、作成者）、名前と説明、メンバーの投稿を新しい順に表示する", async ({
    page,
  }) => {
    const name = `list-e2のリスト ${Date.now()}`;
    const rkey = await createList(name);
    const older = `list-e2の古い投稿 ${Date.now()}`;
    const newer = `list-e2の新しい投稿 ${Date.now()}`;
    for (const text of [older, newer]) {
      await createRecord("bob.test", {
        $type: "app.bsky.feed.post",
        text,
        createdAt: new Date().toISOString(),
      });
    }
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "リスト" }).click();
      await expect(main.getByText(name, { exact: true })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();

    await main.getByText(name, { exact: true }).click();

    await expect(page).toHaveURL(`/alice.test/lists/${rkey}`);
    await expect(main.getByRole("heading", { name })).toBeVisible();
    await expect(main.getByText(`${name}の説明`)).toBeVisible();
    await expect(main.getByRole("link", { name: "戻る" })).toBeVisible();
    await expect(main.getByText("@alice.test が作成")).toBeVisible();
    await expect(async () => {
      await page.reload();
      await expect(main.getByText(newer)).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(main.getByText(/^list-e2の(古い|新しい)投稿/)).toHaveText([
      newer,
      older,
    ]);
  });

  test("list-e3: 詳細の「メンバー」タブに、リストのメンバーを一覧表示する", async ({
    page,
  }) => {
    const rkey = await createList(`list-e3のリスト ${Date.now()}`);
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.getByRole("tab", { name: "メンバー" })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();

    await main.getByRole("tab", { name: "メンバー" }).click();

    await expect(main.getByRole("tab", { name: "メンバー" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(main.getByText(/^@?bob\.test$/)).toBeVisible();
  });

  test("list-e4: 管理画面の「新しいリスト」から、名前と説明を入力してリストを作る", async ({
    page,
  }) => {
    const name = `list-e4のリスト ${Date.now()}`;
    await page.goto("/lists");
    const main = page.getByRole("main");

    await main.getByRole("button", { name: "新しいリスト" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("名前").fill(name);
    await dialog.getByLabel("説明").fill(`${name}の説明`);
    const submitted = page.waitForResponse(
      (res) => res.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: "作成する" }).click();
    await submitted;

    await expect(async () => {
      await page.reload();
      await expect(main.getByText(name, { exact: true })).toBeVisible({
        timeout: 1000,
      });
      await expect(main.getByText(`${name}の説明`)).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
  });

  test("list-e5: 自分のリスト詳細の「…」メニューから、名前と説明を編集する", async ({
    page,
  }) => {
    const rkey = await createList(`list-e5のリスト ${Date.now()}`);
    const name = `list-e5の編集後 ${Date.now()}`;
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.getByRole("button", { name: "操作" })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();

    await main.getByRole("button", { name: "操作" }).click();
    await page.getByRole("button", { name: "編集する" }).click(menuItemClick);
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("名前").fill(name);
    await dialog.getByLabel("説明").fill(`${name}の説明`);
    const submitted = page.waitForResponse(
      (res) => res.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: "保存する" }).click();
    await submitted;

    await expect(async () => {
      await page.reload();
      await expect(main.getByRole("heading", { name })).toBeVisible({
        timeout: 1000,
      });
      await expect(main.getByText(`${name}の説明`)).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
  });

  test("list-e19: リストの作成・編集に失敗すると、入力した内容を残したままエラーを表示する", async ({
    page,
  }) => {
    await page.goto("/lists");
    await page.route(/\/api\/my-lists/, (route) =>
      route.fulfill({ status: 500 }),
    );
    await page
      .getByRole("main")
      .getByRole("button", { name: "新しいリスト" })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("名前").fill("list-e19の名前");
    await dialog.getByRole("button", { name: "作成する" }).click();

    await expect(dialog.getByRole("alert")).toHaveText(
      "リストを保存できませんでした",
    );
    await expect(dialog.getByLabel("名前")).toHaveValue("list-e19の名前");
  });

  test("list-e20: リストの削除に失敗すると、押す前の表示に戻す", async ({
    page,
  }) => {
    const name = `list-e20のリスト ${Date.now()}`;
    const rkey = await createList(name);
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    const menu = main.getByRole("button", { name: "操作" });
    await expect(async () => {
      await page.reload();
      await expect(menu).toBeVisible({ timeout: 1000 });
    }).toPass();

    await page.route(/\/api\/my-lists/, (route) =>
      route.fulfill({ status: 500 }),
    );
    await menu.click();
    await page.getByRole("button", { name: "削除する" }).click(menuItemClick);
    const failed = page.waitForResponse(/\/api\/my-lists/);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "削除する" })
      .click();
    await failed;

    await expect(menu).toBeEnabled();
    await expect(main.getByRole("heading", { name })).toBeVisible();
  });

  test("list-e6: 自分のリスト詳細の「…」メニューから、確認のうえリストとメンバーを削除し、プロフィールに戻る", async ({
    page,
  }) => {
    const name = `list-e6のリスト ${Date.now()}`;
    const rkey = await createList(name);
    const alice = await resolveHandle("alice.test");
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.getByRole("button", { name: "操作" })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();

    await main.getByRole("button", { name: "操作" }).click();
    await page.getByRole("button", { name: "削除する" }).click(menuItemClick);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "削除する" })
      .click();

    await expect(page).toHaveURL("/alice.test");
    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "リスト" }).click();
      await expect(main.getByText(name, { exact: true })).toBeHidden({
        timeout: 1000,
      });
    }).toPass();
    const response = await fetch(
      `${PDS_URL}/xrpc/com.atproto.repo.listRecords?repo=${alice}&collection=app.bsky.graph.listitem&limit=100`,
    );
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const { records } = (await response.json()) as {
      records: { value: { list: string } }[];
    };
    expect(
      records.filter(
        ({ value }) =>
          value.list ===
          AtUri.make(alice, "app.bsky.graph.list", rkey).toString(),
      ),
    ).toEqual([]);
  });

  test("list-e7: 自分のリストの「メンバー」タブで、ハンドルを入力してアカウントを追加する", async ({
    page,
  }) => {
    const list = await createEmptyList(`list-e7のリスト ${Date.now()}`);
    const rkey = new AtUri(list.uri).rkey;
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main
        .getByRole("tab", { name: "メンバー" })
        .click({ timeout: 1000 });
      await expect(main.getByLabel("ハンドル")).toBeVisible({ timeout: 1000 });
    }).toPass();

    await main.getByLabel("ハンドル").fill("bob.test");
    const submitted = page.waitForResponse(
      (res) =>
        res.url().includes("/api/list-members") &&
        res.request().method() === "POST",
    );
    await main.getByRole("button", { name: "追加する" }).click();
    await submitted;

    await expect(async () => {
      await page.reload();
      await main
        .getByRole("tab", { name: "メンバー" })
        .click({ timeout: 1000 });
      await expect(main.getByText(/^@?bob\.test$/)).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
  });

  test("list-e8: 自分のリストの「メンバー」タブで、メンバーを削除する", async ({
    page,
  }) => {
    const rkey = await createList(`list-e8のリスト ${Date.now()}`);
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main
        .getByRole("tab", { name: "メンバー" })
        .click({ timeout: 1000 });
      await expect(main.getByText(/^@?bob\.test$/)).toBeVisible({
        timeout: 1000,
      });
    }).toPass();

    const submitted = page.waitForResponse((res) =>
      res.url().includes("/api/list-members"),
    );
    await main.getByRole("button", { name: "削除", exact: true }).click();
    await submitted;

    await expect(async () => {
      await page.reload();
      await main
        .getByRole("tab", { name: "メンバー" })
        .click({ timeout: 1000 });
      await expect(main.getByText(/^@?bob\.test$/)).toBeHidden({
        timeout: 1000,
      });
    }).toPass();
  });

  test("list-e17: メンバーの追加に失敗すると、入力したハンドルを残したままエラーを表示する", async ({
    page,
  }) => {
    const list = await createEmptyList(`list-e17のリスト ${Date.now()}`);
    await page.goto(`/alice.test/lists/${new AtUri(list.uri).rkey}`);
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main
        .getByRole("tab", { name: "メンバー" })
        .click({ timeout: 1000 });
      await expect(main.getByLabel("ハンドル")).toBeVisible({ timeout: 1000 });
    }).toPass();

    await main.getByLabel("ハンドル").fill("notfound.test");
    await main.getByRole("button", { name: "追加する" }).click();

    await expect(main.getByRole("alert")).toHaveText(
      "メンバーを追加できませんでした",
    );
    await expect(main.getByLabel("ハンドル")).toHaveValue("notfound.test");
  });

  test("list-e18: メンバーの削除に失敗すると、押す前の表示に戻す", async ({
    page,
  }) => {
    const rkey = await createList(`list-e18のリスト ${Date.now()}`);
    await page.goto(`/alice.test/lists/${rkey}`);
    const main = page.getByRole("main");
    const remove = main.getByRole("button", { name: "削除", exact: true });
    await expect(async () => {
      await page.reload();
      await main
        .getByRole("tab", { name: "メンバー" })
        .click({ timeout: 1000 });
      await expect(remove).toBeVisible({ timeout: 1000 });
    }).toPass();

    await page.route(/\/api\/list-members/, (route) =>
      route.fulfill({ status: 500 }),
    );
    const failed = page.waitForResponse(/\/api\/list-members/);
    await remove.click();
    await failed;

    await expect(remove).toBeEnabled();
  });

  test("list-e9: メンバーの投稿は、タイムラインと同じ規則でリプライを絞り込む", async ({
    page,
  }) => {
    const rkey = await createList(`list-e9のリスト ${Date.now()}`);
    const alicePost = await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: "list-e9: aliceの投稿",
      createdAt: new Date().toISOString(),
    });
    await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: "list-e9: aliceへの返信",
      reply: { root: alicePost, parent: alicePost },
      createdAt: new Date().toISOString(),
    });
    const root = await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: "list-e9: bobの投稿",
      createdAt: new Date().toISOString(),
    });
    await createRecord("bob.test", {
      $type: "app.bsky.feed.post",
      text: "list-e9: bob自身への返信",
      reply: { root, parent: root },
      createdAt: new Date().toISOString(),
    });

    await page.goto(`/alice.test/lists/${rkey}`);

    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.getByText("list-e9: bob自身への返信")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    await expect(main.getByText("list-e9: aliceへの返信")).toHaveCount(0);
  });

  test("list-e10: リスト一覧はプロフィールのヘッダーとタブの下に、そのアカウントのリストだけを出す。自分のプロフィールでも作成フォームは出さない", async ({
    page,
  }) => {
    const name = `list-e10のリスト ${Date.now()}`;
    await createList(name);
    await page.goto("/alice.test");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "リスト" }).click();
      await expect(main.getByText(name, { exact: true })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    await expect(main.getByRole("tab", { name: "リスト" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      main.getByRole("button", { name: "新しいリスト" }),
    ).toBeHidden();

    await page.goto("/bob.test");
    await main.getByRole("tab", { name: "リスト" }).click();

    await expect(main.getByText(/^@?bob\.test$/)).toBeVisible();
    await expect(
      page.getByRole("status", { name: "読み込み中", exact: true }),
    ).toBeHidden();
    await expect(main.getByText(name, { exact: true })).toBeHidden();
  });

  test("list-e11: サイドメニューの「リスト」から、自分のリストの管理画面（`/lists`）を開き、自分のリストを一覧表示する", async ({
    page,
  }) => {
    const name = `list-e11のリスト ${Date.now()}`;
    await createList(name);
    await page.goto("/");

    await page
      .getByRole("link", { name: "リスト", exact: true })
      .first()
      .click();

    await expect(page).toHaveURL("/lists");
    const main = page.getByRole("main");
    await expect(async () => {
      await page.reload();
      await expect(main.getByText(name, { exact: true })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
  });

  test("list-e12: プロフィールのフォローボタンの右の「…」メニューの「リストに追加」から、そのアカウントを自分のリストに追加・削除する", async ({
    page,
  }) => {
    const name = `list-e12のリスト ${Date.now()}`;
    await createEmptyList(name);
    await page.goto("/bob.test");
    const main = page.getByRole("main");
    const dialog = page.getByRole("dialog", { name: "リストに追加" });
    const row = dialog.getByRole("listitem").filter({ hasText: name });

    const reopen = async (button: "追加" | "削除") => {
      await expect(async () => {
        await page.reload();
        await main.getByRole("button", { name: "その他" }).click();
        await page
          .getByRole("button", { name: "リストに追加" })
          .click(menuItemClick);
        await expect(row.getByRole("button", { name: button })).toBeVisible({
          timeout: 1000,
        });
      }).toPass();
    };

    await reopen("追加");
    const click = async (button: "追加" | "削除") => {
      const submitted = page.waitForResponse((res) =>
        res.url().includes("/api/list-members"),
      );
      await row.getByRole("button", { name: button }).click();
      await submitted;
    };
    await click("追加");
    await reopen("削除");
    await click("削除");
    await reopen("追加");
  });

  test("list-e14: 詳細の「投稿」「メンバー」タブは、一番下までスクロールすると続きを読み込む", async ({
    page,
  }) => {
    const now = Date.now();
    const list = await createEmptyList(`list-e14のリスト ${now}`);
    const dids = Array.from(
      { length: 50 },
      (_, i) =>
        `did:plc:${"b".repeat(22)}${"abcdefg"[i % 7]}${"abcdefgh"[Math.floor(i / 7)]}`,
    );
    const bob = await resolveHandle("bob.test");
    const itemUris = await createRecords(
      "alice.test",
      [...dids, bob].map((subject, i) => ({
        $type: "app.bsky.graph.listitem",
        subject,
        list: list.uri,
        createdAt: new Date(now - i).toISOString(),
      })),
    );
    const texts = Array.from(
      { length: 51 },
      (_, i) => `list-e14-${now} ${i + 1}件目`,
    );
    const postUris = await createRecords(
      "bob.test",
      texts.map((text, i) => ({
        $type: "app.bsky.feed.post",
        text,
        createdAt: new Date(now - i).toISOString(),
      })),
    );
    const main = page.getByRole("main");
    const posts = main.getByText(`list-e14-${now} `);
    const members = main
      .getByRole("listitem")
      .filter({ hasText: /did:plc:b{22}|bob\.test/ });

    await expect(async () => {
      await page.goto(`/alice.test/lists/${new AtUri(list.uri).rkey}`);
      await expect(posts).toHaveText(texts.slice(0, 50), { timeout: 1000 });
      await posts.last().scrollIntoViewIfNeeded();
      await expect(posts).toHaveText(texts, { timeout: 1000 });
    }).toPass();

    await expect(async () => {
      await page.reload();
      await main.getByRole("tab", { name: "メンバー" }).click();
      await expect(members).toHaveCount(50, { timeout: 1000 });
      await members.last().scrollIntoViewIfNeeded();
      await expect(members).toHaveCount(51, { timeout: 1000 });
      await expect(members.last()).toContainText("bob.test");
    }).toPass();

    await deleteRecords("alice.test", itemUris);
    await deleteRecords("bob.test", postUris);
  });

  test("list-e15: リストの一覧は、一番下までスクロールすると続きを読み込む", async ({
    page,
  }) => {
    const prefix = `list-e15のリスト ${Date.now()}`;
    const uris = await createRecords(
      "alice.test",
      Array.from({ length: 51 }, (_, i) => ({
        $type: "app.bsky.graph.list",
        purpose: "app.bsky.graph.defs#curatelist",
        name: `${prefix} ${i + 1}件目`,
        createdAt: new Date(Date.UTC(2020, 0, 1) - i).toISOString(),
      })),
    );
    const lists = page.getByRole("main").getByText(prefix);
    const oldest = lists.filter({ hasText: " 51件目" });

    await expect(async () => {
      await page.goto("/lists");
      await expect(lists.first()).toBeVisible({ timeout: 1000 });
      await expect(oldest).toBeHidden({ timeout: 1000 });
      await lists.last().scrollIntoViewIfNeeded();
      await expect(oldest).toBeVisible({ timeout: 1000 });
    }).toPass();

    await deleteRecords("alice.test", uris);
  });

  test("list-e16: 「リストに追加」ダイアログは、一番下までスクロールすると続きを読み込む", async ({
    page,
  }) => {
    const prefix = `list-e16のリスト ${Date.now()}`;
    const uris = await createRecords(
      "alice.test",
      Array.from({ length: 51 }, (_, i) => ({
        $type: "app.bsky.graph.list",
        purpose: "app.bsky.graph.defs#curatelist",
        name: `${prefix} ${i + 1}件目`,
        createdAt: new Date(Date.UTC(2019, 0, 1) - i).toISOString(),
      })),
    );
    const lists = page
      .getByRole("dialog", { name: "リストに追加" })
      .getByRole("listitem")
      .filter({ hasText: prefix });
    const oldest = lists.filter({ hasText: " 51件目" });

    await expect(async () => {
      await page.goto("/bob.test");
      await page
        .getByRole("main")
        .getByRole("button", { name: "その他" })
        .click();
      await page
        .getByRole("button", { name: "リストに追加" })
        .click(menuItemClick);
      await expect(lists.first()).toBeVisible({ timeout: 1000 });
      await expect(oldest).toBeHidden({ timeout: 1000 });
      await lists.last().scrollIntoViewIfNeeded();
      await expect(oldest).toBeVisible({ timeout: 1000 });
    }).toPass();

    await deleteRecords("alice.test", uris);
  });

  test("list-e13: 自分のプロフィールにも「…」メニューを出す", async ({
    page,
  }) => {
    await page.goto("/alice.test");
    await expect(
      page.getByRole("main").getByRole("button", { name: "その他" }),
    ).toBeVisible();
  });
});
