import { INVALID_HANDLE, isValidHandle } from "@atproto/syntax";

export { INVALID_HANDLE };

export type Handle = `${string}.${string}`;

export function isHandle(handle: string): handle is Handle {
  return isValidHandle(handle);
}

export function asHandle(handle: string): Handle {
  return isHandle(handle) ? handle : INVALID_HANDLE;
}
