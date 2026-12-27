import { createServer, type Server } from "node:http";
import net from "node:net";

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";

import { linkCardFetcherFactory } from "./link-card-fetcher";

const PUBLIC_IP = "8.8.8.8";
const SHIFT_JIS_NIHONGO = Buffer.from("93fa967b8cea", "hex");

const html = (head: string) => ({
  status: 200,
  headers: { "content-type": "text/html" },
  body: `<html><head>${head}</head></html>`,
});

const responses: Record<
  string,
  { status: number; headers: Record<string, string>; body: string | Buffer }
> = {
  "/page": html("<title>ページ</title>"),
  "/redirect-to-private": {
    status: 302,
    headers: { location: "http://127.0.0.1/page" },
    body: "",
  },
  "/public-thumb": html(
    `<title>ページ</title><meta property="og:image" content="/thumb.png">`,
  ),
  "/private-thumb": html(
    `<title>ページ</title><meta property="og:image" content="http://127.0.0.1/thumb.png">`,
  ),
  "/unusual-html": html(
    `<!-- <meta property="og:title" content="コメント"> -->
    <meta property=og:title content="a > b &eacute;">
    <meta name=description content=説明>`,
  ),
  "/utf-8-without-charset": html(`<meta property="og:title" content="日本語">`),
  "/shift-jis-header": {
    status: 200,
    headers: { "content-type": "text/html; charset=Shift_JIS" },
    body: Buffer.concat([
      Buffer.from("<title>"),
      SHIFT_JIS_NIHONGO,
      Buffer.from("</title>"),
    ]),
  },
  "/shift-jis-meta": {
    status: 200,
    headers: { "content-type": "text/html" },
    body: Buffer.concat([
      Buffer.from('<meta charset="shift_jis"><title>'),
      SHIFT_JIS_NIHONGO,
      Buffer.from("</title>"),
    ]),
  },
  "/thumb.png": {
    status: 200,
    headers: { "content-type": "image/png" },
    body: "png",
  },
};

describe("LinkCardFetcher", () => {
  const linkCardFetcher = linkCardFetcherFactory({
    env: { isProduction: true },
  });
  let server: Server;

  beforeAll(async () => {
    server = createServer((req, res) => {
      const response = responses[req.url ?? ""];
      res.writeHead(response?.status ?? 404, response?.headers);
      res.end(response?.body);
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
  });

  afterAll(() => {
    server.close();
  });

  const connectAllPortsToFakeServer = () => {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error();
    const { connect } = net;
    vi.spyOn(net, "connect").mockImplementation((options: unknown) => {
      if (typeof options !== "object" || !options || !("host" in options)) {
        throw new Error();
      }
      return connect({
        ...options,
        host: options.host === PUBLIC_IP ? "127.0.0.1" : String(options.host),
        port: address.port,
      });
    });
  };

  beforeEach(connectAllPortsToFakeServer);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("公開アドレスの場合、サムネイル付きのリンクカードを返す", async () => {
    // act
    const card = await linkCardFetcher.find(`http://${PUBLIC_IP}/public-thumb`);

    // assert
    expect(card).toMatchObject({ title: "ページ", thumb: expect.any(Blob) });
  });

  test("引用符なしの属性・属性値の「>」・文字参照・コメント内のmetaを含む場合、HTMLの仕様どおりに読み取る", async () => {
    // act
    const card = await linkCardFetcher.find(`http://${PUBLIC_IP}/unusual-html`);

    // assert
    expect(card).toMatchObject({ title: "a > b é", description: "説明" });
  });

  test.each([
    ["文字コードの宣言がないUTF-8の", "/utf-8-without-charset"],
    ["Content-TypeでShift_JISを宣言している", "/shift-jis-header"],
    ["metaでShift_JISを宣言している", "/shift-jis-meta"],
  ])("%s場合、文字化けせずに読み取る", async (_, path) => {
    // act
    const card = await linkCardFetcher.find(`http://${PUBLIC_IP}${path}`);

    // assert
    expect(card).toMatchObject({ title: "日本語" });
  });

  test.each([
    ["ループバックアドレス", "http://127.0.0.1/page"],
    ["ループバックアドレスに解決されるホスト名", "http://localhost/page"],
    ["私的アドレスへのリダイレクト", `http://${PUBLIC_IP}/redirect-to-private`],
  ])("%sの場合、取得せずundefinedを返す", async (_, url) => {
    // act
    const card = await linkCardFetcher.find(url);

    // assert
    expect(card).toBeUndefined();
  });

  test("サムネイルが私的アドレスにある場合、サムネイルなしのリンクカードを返す", async () => {
    // act
    const card = await linkCardFetcher.find(
      `http://${PUBLIC_IP}/private-thumb`,
    );

    // assert
    expect(card).toEqual({
      title: "ページ",
      description: "",
      thumb: undefined,
    });
  });
});
