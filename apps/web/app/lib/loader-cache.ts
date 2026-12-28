import { useEffect } from "react";
import {
  type ClientLoaderFunctionArgs,
  useLocation,
  useMatches,
} from "react-router";

const cache = new Map<string, unknown>();

export const clearLoaderCache = () => cache.clear();

export function useLoaderCache() {
  const { pathname } = useLocation();
  const loaderData = useMatches().at(-1)?.loaderData;

  useEffect(() => {
    cache.set(pathname, loaderData);
  }, [pathname, loaderData]);
}

export const cachedClientLoader =
  <T>() =>
  async ({ request, serverLoader }: ClientLoaderFunctionArgs) => {
    const cached = cache.get(new URL(request.url).pathname);
    if (cached === undefined) return serverLoader<T>();
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    return cached as Awaited<ReturnType<typeof serverLoader<T>>>;
  };
