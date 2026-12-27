import type { Handle } from "../domain/handle.js";

export interface IHandleResolver {
  resolve: (handle: Handle) => Promise<string | undefined>;
}
