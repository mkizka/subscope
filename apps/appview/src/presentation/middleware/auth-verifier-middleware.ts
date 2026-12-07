import type { Did } from "@atproto/did";
import {
  type LexRouterAuthContext,
  LexServerAuthError,
} from "@atproto/lex-server";

import type { ITokenVerifier } from "../../application/interfaces/token-verifier.js";

export class AuthVerifierMiddleware {
  constructor(private readonly tokenVerifier: ITokenVerifier) {}

  async loginRequired(ctx: LexRouterAuthContext) {
    const did = await this.optionalAuth(ctx);
    if (!did) {
      throw new LexServerAuthError(
        "AuthenticationRequired",
        "Authentication required",
      );
    }
    return { did };
  }

  async optionalAuth(ctx: LexRouterAuthContext): Promise<Did | null> {
    const credentials = await this.tokenVerifier.verify(ctx);
    return credentials?.did ?? null;
  }
}
