import { createSafeFetch } from "@atproto-labs/fetch-node";

import type { ILinkCardFetcher } from "@/app/server/application/interfaces/link-card-fetcher";
import type { Env } from "@/app/server/env";

const THUMB_MAX_BYTES = 1_000_000;
const THUMB_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

const decode = (s: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, e: string) => {
    if (e.startsWith("#")) {
      return String.fromCodePoint(Number(e.slice(1).replace(/^x/i, "0x")));
    }
    return ENTITIES[e.toLowerCase()] ?? match;
  });

const attr = (tag: string, name: string) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(
    tag,
  );
  return m && (m[1] ?? m[2]);
};

const findMeta = (html: string, key: string) => {
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const name = attr(tag, "property") ?? attr(tag, "name");
    const content = attr(tag, "content");
    if (name?.toLowerCase() === key && content) return decode(content.trim());
  }
  return undefined;
};

const findTitle = (html: string) => {
  const m = /<title[^>]*>([^<]*)<\/title>/i.exec(html);
  return m?.[1] && decode(m[1].trim());
};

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
        if (
          !res.ok ||
          !res.headers.get("content-type")?.includes("text/html")
        ) {
          return undefined;
        }
        const html = await res.text();
        const image = findMeta(html, "og:image");
        return {
          title: findMeta(html, "og:title") ?? findTitle(html) ?? "",
          description:
            findMeta(html, "og:description") ??
            findMeta(html, "description") ??
            "",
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
