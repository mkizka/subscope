import { AtUri } from "@atproto/syntax";
import { isHandle } from "@repo/common/domain";

import type { IHandleResolver } from "../interfaces/handle-resolver.js";

const resolved = Symbol("resolved");

const markResolved = (uri: AtUri) =>
  Object.assign(uri, { [resolved]: true as const });

export type ResolvedAtUri = ReturnType<typeof markResolved>;

export class AtUriService {
  constructor(private readonly handleResolver: IHandleResolver) {}

  async resolveHostname(uri: AtUri): Promise<ResolvedAtUri> {
    if (!isHandle(uri.hostname)) return markResolved(uri);
    const { [uri.hostname]: did } = await this.handleResolver.resolveMany([
      uri.hostname,
    ]);
    return markResolved(did ? AtUri.make(did, uri.collection, uri.rkey) : uri);
  }
}
