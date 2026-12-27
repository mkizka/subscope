import { HandleResolver as AtprotoHandleResolver } from "@atproto/identity";
import { Client, XrpcResponseError } from "@atproto/lex";
import resolveHandle from "@repo/client/com/atproto/identity/resolveHandle";

import type { Handle } from "../../domain/handle.js";
import type { IHandleResolver } from "../../interface/handle-resolver.js";

export class HandleResolver implements IHandleResolver {
  private readonly resolver = new AtprotoHandleResolver();
  private readonly client;

  constructor(env: { ATPROTO_HANDLE_RESOLVER_URL?: string }) {
    this.client =
      env.ATPROTO_HANDLE_RESOLVER_URL &&
      new Client(env.ATPROTO_HANDLE_RESOLVER_URL);
  }

  async resolve(handle: Handle) {
    if (!this.client) {
      return await this.resolver.resolve(handle);
    }
    try {
      const { did } = await this.client.call(resolveHandle, { handle });
      return did;
    } catch (error) {
      if (error instanceof XrpcResponseError) {
        return undefined;
      }
      throw error;
    }
  }
}
