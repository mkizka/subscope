import type { Client } from "@atproto/lex";
import type { NodeOAuthClient } from "@atproto/oauth-client-node";

export type OAuthState = { inviteCode?: string; returnTo?: string };

export interface IOAuthClient {
  authorize: (identifier: string, state?: OAuthState) => Promise<string>;
  callback: (
    params: URLSearchParams,
  ) => Promise<{ client: Client; state: OAuthState }>;
  restore: (did: string) => Promise<Client | null>;
  canWrite: (did: string) => Promise<boolean>;
  getAccountUrl: (did: string) => Promise<string | null>;
  scope: string;
  clientMetadata: object;
  jwks: NodeOAuthClient["jwks"];
}
