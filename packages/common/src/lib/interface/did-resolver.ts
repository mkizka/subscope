import type { Did } from "@atproto/did";

import type { Handle } from "../domain/handle.js";

export interface IDidResolver {
  resolve: (did: Did) => Promise<{
    signingKey: string;
    handle: Handle;
    pds: URL;
  }>;
}

export class DidResolutionError extends Error {
  constructor(did: Did) {
    super(`Failed to resolve DID: ${did} `);
    this.name = "DidResolutionError";
  }
}

export class DidNotFoundError extends DidResolutionError {
  constructor(did: Did) {
    super(did);
    this.name = "DidNotFoundError";
  }
}
