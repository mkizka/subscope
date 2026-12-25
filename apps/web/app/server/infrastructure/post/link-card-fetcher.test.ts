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

const html = (head: string) => ({
  status: 200,
  headers: { "content-type": "text/html" },
  body: `<html><head>${head}</head></html>`,
});

const responses: Record<
  string,
  { status: number; headers: Record<string, string>; body: string }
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
