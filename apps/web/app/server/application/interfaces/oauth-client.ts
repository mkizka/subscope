import type { Client } from "@atproto/lex";
import type { NodeOAuthClient } from "@atproto/oauth-client-node";

export type OAuthState = {
  returnTo?: string;
};

type AuthorizeOptions = OAuthState & { readonly?: boolean };

export interface IOAuthClient {
  authorize: (
    identifier: string,
    options?: AuthorizeOptions,
  ) => Promise<string>;
  authorizeWithBluesky: (options?: AuthorizeOptions) => Promise<string>;
  // 認可に失敗したときは client が null
  callback: (
    params: URLSearchParams,
  ) => Promise<{ client: Client | null; state: OAuthState }>;
  restore: (did: string) => Promise<Client | null>;
  revoke: (did: string) => Promise<void>;
  canWrite: (did: string) => Promise<boolean>;
  getAccountUrl: (did: string) => Promise<string | null>;
  scope: string;
  clientMetadata: object;
  jwks: NodeOAuthClient["jwks"];
}
