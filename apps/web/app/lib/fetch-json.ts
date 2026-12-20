export class FetchJsonError extends Error {
  constructor(
    url: string,
    readonly status: number,
  ) {
    super(`${url}の取得に失敗しました`);
  }
}

export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, init);
  if (response.redirected) {
    window.location.assign(response.url);
    return new Promise<T>(() => {});
  }
  if (!response.ok) {
    throw new FetchJsonError(url, response.status);
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return response.json() as Promise<T>;
}
