import { JoseKey } from "@atproto/jwk-jose";
import { Client } from "@atproto/lex";
import {
  NodeOAuthClient,
  type NodeSavedSessionStore,
  type NodeSavedStateStore,
  type OAuthSession,
  requestLocalLock,
} from "@atproto/oauth-client-node";
import type { ILoggerManager } from "@repo/common/interface";
import { z } from "zodV4";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { Env } from "@/app/server/env";

const issuerSchema = z.object({ issuer: z.string() });
const tokenSchema = z.object({ token: z.string() });

export const oauthClientFactory = async ({
  oauthStateStore,
  oauthSessionStore,
  loggerManager,
  env,
}: {
  oauthStateStore: NodeSavedStateStore;
  oauthSessionStore: NodeSavedSessionStore;
  loggerManager: ILoggerManager;
  env: Pick<
    Env,
    | "isProduction"
    | "PUBLIC_URL"
    | "APPVIEW_URL"
    | "APPVIEW_DID"
    | "PRIVATE_KEY_ES256_B64"
    | "ATPROTO_PLC_URL"
    | "ATPROTO_HANDLE_RESOLVER_URL"
  >;
}): Promise<IOAuthClient> => {
  const appviewAud = `${env.APPVIEW_DID}#bsky_appview`;
  const scope = [
    "atproto",
    "repo?collection=app.bsky.feed.post&collection=app.bsky.feed.threadgate&collection=app.bsky.feed.like&collection=app.bsky.feed.repost&collection=app.bsky.graph.follow&collection=app.bsky.graph.listitem&action=create&action=delete",
    "repo:app.bsky.graph.list",
    "repo:app.bsky.actor.profile?action=create&action=update",
    "blob:image/*",
    `include:me.subsco.authFull?aud=${encodeURIComponent(appviewAud)}`,
    `include:app.bsky.authViewAll?aud=${encodeURIComponent(appviewAud)}`,
  ].join(" ");
  const redirectUri = `${env.PUBLIC_URL}/oauth/callback`;

  const clientMetadata = env.isProduction
    ? {
        client_name: "Subscope",
        client_id: `${env.PUBLIC_URL}/oauth/client-metadata.json`,
        client_uri: env.PUBLIC_URL,
        jwks_uri: `${env.PUBLIC_URL}/oauth/jwks.json`,
        redirect_uris: [redirectUri],
        scope,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        application_type: "web",
        token_endpoint_auth_method: "private_key_jwt",
        token_endpoint_auth_signing_alg: "ES256",
        dpop_bound_access_tokens: true,
      }
    : {
        client_id: `http://localhost?${new URLSearchParams({ redirect_uri: redirectUri, scope })}`,
        redirect_uris: [redirectUri],
        scope,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        application_type: "native",
        token_endpoint_auth_method: "none",
        dpop_bound_access_tokens: true,
      };

  const keyset = env.isProduction
    ? [
        await JoseKey.fromImportable(
          Buffer.from(env.PRIVATE_KEY_ES256_B64, "base64").toString(),
          "key1",
        ),
      ]
    : undefined;

  const client = new NodeOAuthClient({
    clientMetadata,
    keyset,
    allowHttp: !env.isProduction,
    plcDirectoryUrl: env.ATPROTO_PLC_URL,
    handleResolver: env.ATPROTO_HANDLE_RESOLVER_URL,
    stateStore: oauthStateStore,
    sessionStore: oauthSessionStore,
    requestLock: requestLocalLock,
  });
  const logger = loggerManager.createLogger("oauthClient");

  const serviceTokens = new Map<
    string,
    Promise<{ token: string; exp: number }>
  >();

  const fetchServiceToken = async (session: OAuthSession, lxm: string) => {
    const exp = Math.floor(Date.now() / 1000) + 60 * 60;
    const params = new URLSearchParams({ aud: appviewAud, lxm, exp: `${exp}` });
    const res = await session.fetchHandler(
      `/xrpc/com.atproto.server.getServiceAuth?${params}`,
    );
    if (!res.ok) throw new Error(`getServiceAuth failed: ${res.status}`);
    const { token } = tokenSchema.parse(await res.json());
    return { token, exp };
  };

  const getServiceToken = async (session: OAuthSession, lxm: string) => {
    const key = `${session.did} ${lxm}`;
    const cached = await serviceTokens.get(key)?.catch(() => null);
    if (cached && cached.exp - Date.now() / 1000 > 60) return cached.token;
    const promise = fetchServiceToken(session, lxm);
    serviceTokens.set(key, promise);
    return (await promise).token;
  };

  const createAgent = (session: OAuthSession) =>
    new Client({
      did: session.did,
      fetchHandler: async (path, init) => {
        const lxm = new URL(path, env.APPVIEW_URL).pathname.slice(
          "/xrpc/".length,
        );
        if (lxm.startsWith("com.atproto.")) {
          return session.fetchHandler(path, init);
        }
        const headers = new Headers(init.headers);
        headers.set(
          "authorization",
          `Bearer ${await getServiceToken(session, lxm)}`,
        );
        return fetch(new URL(path, env.APPVIEW_URL), { ...init, headers });
      },
    });

  return {
    async authorize(identifier, state) {
      const url = await client.authorize(identifier, { state });
      return url.toString();
    },
    async callback(params) {
      const { session, state } = await client.callback(params);
      return { client: createAgent(session), state };
    },
    async restore(did) {
      try {
        return createAgent(await client.restore(did));
      } catch (e) {
        logger.warn(e, "Failed to restore OAuth session");
        return null;
      }
    },
    async getAccountUrl(did) {
      try {
        const session = await client.restore(did);
        const { issuer } = issuerSchema.parse(session.serverMetadata);
        return `${issuer}/account`;
      } catch (e) {
        logger.warn(e, "Failed to restore OAuth session");
        return null;
      }
    },
    scope,
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    clientMetadata: client.clientMetadata,
    jwks: client.jwks,
  };
};
