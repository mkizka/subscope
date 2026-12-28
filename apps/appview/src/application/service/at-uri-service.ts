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
    const [resolvedUri = markResolved(uri)] = await this.resolveHostnames([
      uri,
    ]);
    return resolvedUri;
  }

  async resolveHostnames(uris: AtUri[]): Promise<ResolvedAtUri[]> {
    const handles = uris.map((uri) => uri.hostname).filter(isHandle);
    if (handles.length === 0) return uris.map(markResolved);
    const dids = await this.handleResolver.resolveMany(handles);
    return uris.map((uri) => {
      const did = isHandle(uri.hostname) && dids[uri.hostname];
      return markResolved(
        did ? AtUri.make(did, uri.collection, uri.rkey) : uri,
      );
    });
  }
}
