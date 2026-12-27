import { createSafeFetch } from "@atproto-labs/fetch-node";
import { type CheerioAPI, loadBuffer } from "cheerio";

import type { ILinkCardFetcher } from "@/app/server/application/interfaces/link-card-fetcher";
import type { Env } from "@/app/server/env";

const THUMB_MAX_BYTES = 1_000_000;
const THUMB_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const parseHtml = (body: ArrayBuffer, contentType: string) => {
  const charset = /charset\s*=\s*["']?([^"';\s]+)/i.exec(contentType)?.[1];
  return loadBuffer(Buffer.from(body), {
    encoding: {
      transportLayerEncodingLabel: charset,
      defaultEncoding: "utf-8",
    },
  });
};

const findMeta = ($: CheerioAPI, key: string) =>
  $(`meta[property="${key}" i], meta[name="${key}" i]`)
    .toArray()
    .map((meta) => $(meta).attr("content")?.trim())
    .find(Boolean);

export const linkCardFetcherFactory = ({
  env,
}: {
  env: Pick<Env, "isProduction">;
}): ILinkCardFetcher => {
  const safeFetch = createSafeFetch({
    allowPrivateIps: !env.isProduction,
    allowHttp: true,
    allowCustomPort: !env.isProduction,
    responseMaxSize: 3 * 1024 * 1024,
    timeout: 5000,
  });
  const get = (url: string) =>
    safeFetch(url, { redirect: "follow", headers: { accept: "text/html" } });

  const fetchThumb = async (url: string) => {
    const res = await get(url);
    const type = res.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!res.ok || !THUMB_TYPES.includes(type)) return undefined;
    const bytes = await res.arrayBuffer();
    return bytes.byteLength <= THUMB_MAX_BYTES
      ? new Blob([bytes], { type })
      : undefined;
  };

  return {
    async find(url) {
      try {
        const res = await get(url);
        const contentType = res.headers.get("content-type") ?? "";
        if (!res.ok || !contentType.includes("text/html")) return undefined;
        const $ = parseHtml(await res.arrayBuffer(), contentType);
        const image = findMeta($, "og:image");
        return {
          title: findMeta($, "og:title") ?? $("title").first().text().trim(),
          description:
            findMeta($, "og:description") ?? findMeta($, "description") ?? "",
          thumb: image
            ? await fetchThumb(new URL(image, res.url).href).catch(
                () => undefined,
              )
            : undefined,
        };
      } catch {
        return undefined;
      }
    },
  };
};
