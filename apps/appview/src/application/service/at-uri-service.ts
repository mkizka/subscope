import { AtUri } from "@atproto/syntax";
import { isHandle } from "@repo/common/domain";

import type { IHandleResolver } from "../interfaces/handle-resolver.js";

export class AtUriService {
  constructor(private readonly handleResolver: IHandleResolver) {}

  async resolveHostname(uri: AtUri): Promise<AtUri> {
    if (!isHandle(uri.hostname)) return uri;
    const { [uri.hostname]: did } = await this.handleResolver.resolveMany([
      uri.hostname,
    ]);
    return did ? AtUri.make(did, uri.collection, uri.rkey) : uri;
  }
}
