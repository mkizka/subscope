import { asDid } from "@atproto/did";
import {
  type LexRouterAuthContext,
  LexServerAuthError,
  serviceAuth,
} from "@atproto/lex-server";

import type { ITokenVerifier } from "../../application/interfaces/token-verifier.js";
import type { Env } from "../../shared/env.js";

export class TokenVerifier implements ITokenVerifier {
  private readonly auth: ReturnType<typeof serviceAuth>;

  constructor(env: Pick<Env, "SERVICE_DID" | "PLC_URL">) {
    this.auth = serviceAuth({
      audience: asDid(env.SERVICE_DID),
      unique: () => Promise.resolve(true),
      plcDirectoryUrl: env.PLC_URL,
    });
  }

  async verify(ctx: LexRouterAuthContext) {
    try {
      const request = new Request(ctx.request.url, {
        headers: ctx.request.headers,
      });
      const { did } = await this.auth({ ...ctx, request });
      return { did };
    } catch (error) {
      if (error instanceof LexServerAuthError) {
        return null;
      }
      throw error;
    }
  }
}
