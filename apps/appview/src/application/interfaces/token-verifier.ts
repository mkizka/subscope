import type { Did } from "@atproto/did";
import type { LexRouterAuthContext } from "@atproto/lex-server";

export interface ITokenVerifier {
  verify: (ctx: LexRouterAuthContext) => Promise<{ did: Did } | null>;
}
