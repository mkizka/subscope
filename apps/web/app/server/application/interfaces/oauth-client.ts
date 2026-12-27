import type { Client } from "@atproto/lex";
import type { NodeOAuthClient } from "@atproto/oauth-client-node";

export type OAuthState = {
  register?: boolean;
  inviteCode?: string;
  returnTo?: string;
};

export interface IOAuthClient {
  authorize: (
    identifier: string,
    options?: OAuthState & { readonly?: boolean },
  ) => Promise<string>;
  // 認可に失敗したときは client が null
  callback: (
    params: URLSearchParams,
  ) => Promise<{ client: Client | null; state: OAuthState }>;
  restore: (did: string) => Promise<Client | null>;
  canWrite: (did: string) => Promise<boolean>;
  getHandle: (did: string) => Promise<string | null>;
  getAccountUrl: (did: string) => Promise<string | null>;
  scope: string;
  clientMetadata: object;
  jwks: NodeOAuthClient["jwks"];
}
