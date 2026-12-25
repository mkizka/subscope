import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { crc32, deflateSync } from "node:zlib";

import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from "@playwright/test";

import { PDS_URL, resolveHandle } from "../../helpers/pds";

const image = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
});

const wideImage = {
  name: "wide.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAC0lEQVR4nGNgwAQAABQAAX3+Hu4AAAAASUVORK5CYII=",
    "base64",
  ),
};

const pngChunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};

const noiseImage = (size: number, metadata: string) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2], 8);
  const rows = Array.from({ length: size }, () =>
    Buffer.concat([Buffer.alloc(1), randomBytes(size * 3)]),
  );
  return {
    name: "noise.png",
    mimeType: "image/png",
    buffer: Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      pngChunk("IHDR", header),
      pngChunk("tEXt", Buffer.from(`Comment\0${metadata}`)),
      pngChunk("IDAT", deflateSync(Buffer.concat(rows))),
      pngChunk("IEND", Buffer.alloc(0)),
    ]),
  };
};

const serveOgpPage = async () => {
  const server = createServer((req, res) => {
    if (req.url === "/thumb.png") {
      res.writeHead(200, { "content-type": image("").mimeType });
      res.end(image("").buffer);
      return;
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(
      `<html><head><title>無視するタイトル</title><meta property="og:title" content="カードのタイトル &amp; 記号"><meta name="description" content="カードの説明"><meta property="og:image" content="/thumb.png"></head></html>`,
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (typeof address !== "object" || !address) throw new Error("no port");
  return { server, url: `http://127.0.0.1:${address.port}/page` };
};

const getLatestPost = async (request: APIRequestContext) => {
  const did = await resolveHandle("alice.test");
  const res = await request.get(
    `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
    { params: { repo: did, collection: "app.bsky.feed.post", limit: 1 } },
  );
  const {
    records: [{ value }],
  }: {
    records: [
      {
        value: {
          text: string;
          embed: {
            images: {
              aspectRatio: unknown;
              image: { size: number; ref: { $link: string } };
            }[];
          };
        };
      },
    ];
  } = await res.json();
  return { did, value };
};

const writeAlt = async (page: Page, { n, alt }: { n: number; alt: string }) => {
  await page.getByRole("button", { name: `画像${n}のALTを編集` }).click();
  const dialog = page.getByRole("dialog", { name: "ALTを追加" });
  await dialog.getByRole("textbox", { name: "ALT" }).fill(alt);
  await dialog.getByRole("button", { name: "完了" }).click();
};

test.describe("投稿欄", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(async () => {
      await page.getByRole("link", { name: "新規投稿" }).click();
      await expect(page.getByRole("textbox", { name: "投稿内容" })).toBeVisible(
        { timeout: 1000 },
      );
    }).toPass();
  });

  test("postForm-e1: 投稿すると開く前の画面に戻り、再読み込みなしでタイムラインの一番上に表示する", async ({
    page,
    request,
  }) => {
    const session = await request.post(
      `${PDS_URL}/xrpc/com.atproto.server.createSession`,
      { data: { identifier: "alice.test", password: "password" } },
    );
    const { did, accessJwt } = await session.json();
    await request.post(`${PDS_URL}/xrpc/com.atproto.repo.putRecord`, {
      headers: { Authorization: `Bearer ${accessJwt}` },
      data: {
        repo: did,
        collection: "app.bsky.actor.profile",
        rkey: "self",
        record: { displayName: "Alice" },
      },
    });
    const text = `postForm-e1: ${Date.now()}`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByRole("button", { name: "投稿", exact: true }).click();

    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();
    await expect(page.getByText(/^postForm-e1: /).first()).toHaveText(text);
  });

  test("postForm-e2: 画像にALTを付けて添付でき、タイムラインにALT付きで表示する", async ({
    page,
  }) => {
    const alt = `postForm-e2: ${Date.now()}`;
    await page.getByLabel("画像を追加").setInputFiles(image("a.png"));
    await writeAlt(page, { n: 1, alt });
    await page.getByRole("button", { name: "投稿", exact: true }).click();

    await expect(page.getByRole("img", { name: alt })).toBeAttached();
  });

  test("postForm-e3: 返信できる人の設定は、投稿と同じrkeyのthreadgateに保存する", async ({
    page,
    request,
  }) => {
    const text = `postForm-e3: ${Date.now()}`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByRole("button", { name: "誰でも返信できます" }).click();
    await page.getByRole("checkbox", { name: "フォロワー" }).check();
    await page.getByRole("checkbox", { name: "メンションした人" }).check();
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();

    const did = await resolveHandle("alice.test");
    const threadgates = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
      {
        params: {
          repo: did,
          collection: "app.bsky.feed.threadgate",
          limit: 1,
        },
      },
    );
    const {
      records: [threadgate],
    }: { records: [{ uri: string; value: { allow: unknown } }] } =
      await threadgates.json();
    expect(threadgate.value.allow).toEqual([
      { $type: "app.bsky.feed.threadgate#followerRule" },
      { $type: "app.bsky.feed.threadgate#mentionRule" },
    ]);
    const postRecord = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.getRecord`,
      {
        params: {
          repo: did,
          collection: "app.bsky.feed.post",
          rkey: threadgate.uri.replace(/.*\//, ""),
        },
      },
    );
    const { value }: { value: { text: string } } = await postRecord.json();
    expect(value.text).toBe(text);
  });

  test("postForm-e5: 添付した画像の縦横比をaspectRatioに保存する", async ({
    page,
    request,
  }) => {
    const text = `postForm-e5: ${Date.now()}`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByLabel("画像を追加").setInputFiles(wideImage);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();

    const { value } = await getLatestPost(request);
    expect(value.text).toBe(text);
    expect(value.embed.images[0]?.aspectRatio).toEqual({
      width: 3,
      height: 2,
    });
  });

  test("postForm-e15: 2MBを超える画像も、2MB以下に縮めて添付する", async ({
    page,
    request,
  }) => {
    const text = `postForm-e15: ${Date.now()}`;
    const file = noiseImage(2000, "");
    expect(file.buffer.length).toBeGreaterThan(2_000_000);
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByLabel("画像を追加").setInputFiles(file);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();

    const { value } = await getLatestPost(request);
    expect(value.text).toBe(text);
    expect(value.embed.images[0]?.image.size).toBeLessThanOrEqual(2_000_000);
  });

  test("postForm-e16: 添付した画像に含まれる位置情報などのメタデータは保存しない", async ({
    page,
    request,
  }) => {
    const text = `postForm-e16: ${Date.now()}`;
    const metadata = "35.6586N 139.7454E";
    const file = noiseImage(10, metadata);
    expect(file.buffer.includes(metadata)).toBe(true);
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByLabel("画像を追加").setInputFiles(file);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();

    const { did, value } = await getLatestPost(request);
    expect(value.text).toBe(text);
    const blob = await request.get(`${PDS_URL}/xrpc/com.atproto.sync.getBlob`, {
      params: { did, cid: value.embed.images[0]?.image.ref.$link ?? "" },
    });
    expect(blob.ok()).toBe(true);
    expect((await blob.body()).includes(metadata)).toBe(false);
  });

  test("postForm-e4: 本文のURLとハッシュタグにfacetsを付ける", async ({
    page,
    request,
  }) => {
    const text = `postForm-e4: ${Date.now()} 日本語 example.com/postForm-6 #subscope`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();

    const did = await resolveHandle("alice.test");
    const posts = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
      { params: { repo: did, collection: "app.bsky.feed.post", limit: 20 } },
    );
    const {
      records,
    }: { records: { value: { text: string; facets: unknown } }[] } =
      await posts.json();
    const post = records.find((record) => record.value.text === text);
    const bytes = (s: string) => Buffer.byteLength(s);
    const urlStart = bytes(text.slice(0, text.indexOf("example.com")));
    const tagStart = bytes(text.slice(0, text.indexOf("#subscope")));
    expect(post?.value.facets).toEqual([
      {
        index: {
          byteStart: urlStart,
          byteEnd: urlStart + bytes("example.com/postForm-6"),
        },
        features: [
          {
            $type: "app.bsky.richtext.facet#link",
            uri: "https://example.com/postForm-6",
          },
        ],
      },
      {
        index: { byteStart: tagStart, byteEnd: tagStart + bytes("#subscope") },
        features: [{ $type: "app.bsky.richtext.facet#tag", tag: "subscope" }],
      },
    ]);
  });

  test("postForm-e6: 本文の@ハンドルに、そのアカウントへのメンションのfacetsを付ける", async ({
    page,
    request,
  }) => {
    const text = `postForm-e6: ${Date.now()} @bob.test`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();

    const did = await resolveHandle("alice.test");
    const posts = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
      { params: { repo: did, collection: "app.bsky.feed.post", limit: 20 } },
    );
    const {
      records,
    }: { records: { value: { text: string; facets: unknown } }[] } =
      await posts.json();
    const post = records.find((record) => record.value.text === text);
    const start = Buffer.byteLength(text.slice(0, text.indexOf("@bob.test")));
    expect(post?.value.facets).toEqual([
      {
        $type: "app.bsky.richtext.facet",
        index: { byteStart: start, byteEnd: start + "@bob.test".length },
        features: [
          {
            $type: "app.bsky.richtext.facet#mention",
            did: await resolveHandle("bob.test"),
          },
        ],
      },
    ]);
  });

  test("postForm-e12: @に続けて入力すると合うアカウントの候補を出し、選ぶとそのハンドルを本文に入れる", async ({
    page,
  }) => {
    const textbox = page.getByRole("textbox", { name: "投稿内容" });
    await textbox.fill("こんにちは @ali");
    await page
      .getByRole("list", { name: "メンションの候補" })
      .getByRole("button", { name: /alice\.test/ })
      .click();

    await expect(textbox).toHaveValue("こんにちは @alice.test ");
    await expect(
      page.getByRole("list", { name: "メンションの候補" }),
    ).not.toBeVisible();
  });

  test("postForm-e7: 画像も引用もない投稿には、本文の最初のURLのリンクカードを付ける", async ({
    page,
    request,
  }) => {
    const { server, url } = await serveOgpPage();

    const text = `postForm-e7: ${Date.now()} ${url} https://example.com`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();
    server.close();

    const did = await resolveHandle("alice.test");
    const posts = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
      { params: { repo: did, collection: "app.bsky.feed.post", limit: 20 } },
    );
    const {
      records,
    }: { records: { value: { text: string; embed: unknown } }[] } =
      await posts.json();
    const post = records.find((record) => record.value.text === text);
    expect(post?.value.embed).toEqual({
      $type: "app.bsky.embed.external",
      external: {
        uri: url,
        title: "カードのタイトル & 記号",
        description: "カードの説明",
        thumb: expect.objectContaining({ mimeType: "image/png" }),
      },
    });
  });

  test("postForm-e8: 入力中に、本文の最初のURLのリンクカードを投稿欄にプレビューする", async ({
    page,
  }) => {
    const { server, url } = await serveOgpPage();
    await page
      .getByRole("textbox", { name: "投稿内容" })
      .fill(`postForm-e8: ${url} https://example.com`);
    const card = page
      .getByRole("main")
      .getByRole("link", { name: /カードのタイトル & 記号/ });
    await expect(card).toContainText("カードの説明");
    await expect(card.locator("img")).toHaveAttribute(
      "src",
      /^data:image\/png;base64,/,
    );
    server.close();
  });

  test("postForm-e10: プレビューのリンクカードを外すと、そのURLのリンクカードを付けずに投稿する", async ({
    page,
    request,
  }) => {
    const { server, url } = await serveOgpPage();

    const text = `postForm-e10: ${Date.now()} ${url}`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    const main = page.getByRole("main");
    await expect(
      main.getByRole("link", { name: /カードのタイトル/ }),
    ).toBeVisible();
    await main.getByRole("button", { name: "リンクカードを外す" }).click();
    await expect(
      main.getByRole("link", { name: /カードのタイトル/ }),
    ).not.toBeVisible();
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "投稿内容" }),
    ).not.toBeVisible();
    server.close();

    const did = await resolveHandle("alice.test");
    const posts = await request.get(
      `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
      { params: { repo: did, collection: "app.bsky.feed.post", limit: 20 } },
    );
    const {
      records,
    }: { records: { value: { text: string; embed?: unknown } }[] } =
      await posts.json();
    const post = records.find((record) => record.value.text === text);
    expect(post).toBeDefined();
    expect(post?.value.embed).toBeUndefined();
  });

  test("postForm-e11: リンクカードを外しても、本文の最初のURLが変われば再びプレビューする", async ({
    page,
  }) => {
    const { server, url } = await serveOgpPage();

    const textbox = page.getByRole("textbox", { name: "投稿内容" });
    await textbox.fill(`postForm-e11: ${url}`);
    const main = page.getByRole("main");
    const card = main.getByRole("link", { name: /カードのタイトル/ });
    await expect(card).toBeVisible();
    await main.getByRole("button", { name: "リンクカードを外す" }).click();
    await expect(card).not.toBeVisible();
    await textbox.fill(`postForm-e11: ${url}2`);
    await expect(card).toHaveAttribute("href", `${url}2`);
    server.close();
  });

  test("postForm-e13: 書きかけで別の画面へ移ろうとすると、破棄してよいか確認する", async ({
    page,
  }) => {
    const textbox = page.getByRole("textbox", { name: "投稿内容" });
    await textbox.fill("postForm-e13: 書きかけ");
    const dialog = page.getByRole("dialog", { name: "投稿を破棄しますか？" });

    await page.getByRole("button", { name: "戻る" }).click();
    await dialog.getByRole("button", { name: "キャンセル" }).click();
    await expect(dialog).toBeHidden();
    await expect(textbox).toHaveValue("postForm-e13: 書きかけ");

    await page.goBack();
    await dialog.getByRole("button", { name: "破棄" }).click();
    await expect(page).toHaveURL("/");
  });

  test("postForm-e14: 返信のページを読み込み直しても、返信先の投稿を表示する", async ({
    page,
  }) => {
    const text = `postForm-e14: ${Date.now()}`;
    await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
    await page.getByRole("button", { name: "投稿", exact: true }).click();
    await page
      .getByRole("article")
      .filter({ hasText: text })
      .getByRole("button", { name: "返信" })
      .click();
    const target = page.getByRole("article", { name: "返信先" });
    await expect(target).toContainText(text);

    await page.reload();

    await expect(target).toContainText(text);
  });

  test.describe(() => {
    test.use({ locale: "ja-JP" });

    test("postForm-e9: 投稿のlangsに、ブラウザの第一言語を保存する", async ({
      page,
      request,
    }) => {
      const text = `postForm-e9: ${Date.now()}`;
      await page.getByRole("textbox", { name: "投稿内容" }).fill(text);
      await page.getByRole("button", { name: "投稿", exact: true }).click();
      await expect(
        page.getByRole("textbox", { name: "投稿内容" }),
      ).not.toBeVisible();

      const did = await resolveHandle("alice.test");
      const posts = await request.get(
        `${PDS_URL}/xrpc/com.atproto.repo.listRecords`,
        { params: { repo: did, collection: "app.bsky.feed.post", limit: 20 } },
      );
      const {
        records,
      }: { records: { value: { text: string; langs: unknown } }[] } =
        await posts.json();
      const post = records.find((record) => record.value.text === text);
      expect(post?.value.langs).toEqual(["ja"]);
    });
  });
});
