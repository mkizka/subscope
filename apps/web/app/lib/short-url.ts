const MAX_PATH_LENGTH = 15;

export function toShortUrl(url: string) {
  if (!URL.canParse(url)) return url;
  const { host, pathname, search, hash } = new URL(url);
  const path = (pathname === "/" ? "" : pathname) + search + hash;
  return (
    host +
    (path.length > MAX_PATH_LENGTH
      ? `${path.slice(0, MAX_PATH_LENGTH - 2)}...`
      : path)
  );
}

export const shortenUrls = (text: string) =>
  text.replace(
    /(^|\s|\()(https?:\/\/\S+)/gm,
    (_, before: string, matched: string) => {
      const trimmed = matched.replace(/[.,;:!?]$/, "");
      const url = trimmed.includes("(") ? trimmed : trimmed.replace(/\)$/, "");
      return before + toShortUrl(url) + matched.slice(url.length);
    },
  );
