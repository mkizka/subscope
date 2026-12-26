import { asDid } from "@atproto/did";
import {
  type LexRouterAuthContext,
  LexServerAuthError,
  serviceAuth,
} from "@atproto/lex-server";
import { createSafeFetch } from "@atproto-labs/fetch-node";
import { RedisDidDocumentStore } from "@repo/common/infrastructure";

import type { ITokenVerifier } from "../../application/interfaces/token-verifier.js";
import type { Env } from "../../shared/env.js";

export class TokenVerifier implements ITokenVerifier {
  private readonly auth: ReturnType<typeof serviceAuth>;

  constructor(env: Pick<Env, "SERVICE_DID" | "PLC_URL" | "REDIS_URL">) {
    this.auth = serviceAuth({
      audience: asDid(env.SERVICE_DID),
      unique: () => Promise.resolve(true),
      plcDirectoryUrl: env.PLC_URL,
      didCache: new RedisDidDocumentStore(env),
      safeFetch: createSafeFetch(),
    });
  }

  async verify(ctx: LexRouterAuthContext) {
    try {
      const { did } = await this.auth(ctx);
      return { did };
    } catch (error) {
      if (error instanceof LexServerAuthError) {
        return null;
      }
      throw error;
    }
  }
}
