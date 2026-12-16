import type { Did } from "@atproto/did";
import { Client, XrpcResponseError } from "@atproto/lex";
import getRepoStatus from "@repo/client/com/atproto/sync/getRepoStatus";

import type { IRepoStatusFetcher } from "../../application/interfaces/external/repo-status-fetcher.js";
import type { Env } from "../../shared/env.js";

export class RepoStatusFetcher implements IRepoStatusFetcher {
  private readonly client;

  constructor(env: Pick<Env, "RELAY_URL">) {
    this.client = new Client(env.RELAY_URL);
  }

  async isDeleted(did: Did): Promise<boolean> {
    try {
      const { status } = await this.client.call(getRepoStatus, { did });
      return status === "deleted";
    } catch (error) {
      if (error instanceof XrpcResponseError) {
        return false;
      }
      throw error;
    }
  }
}
