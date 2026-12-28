import { INVALID_HANDLE, isValidHandle } from "@atproto/syntax";

export { INVALID_HANDLE };

export type Handle = `${string}.${string}`;

export function isHandle(handle: string): handle is Handle {
  return isValidHandle(handle);
}

export function asHandle(handle: string): Handle {
  const normalized = handle.toLowerCase();
  return isHandle(normalized) ? normalized : INVALID_HANDLE;
}
