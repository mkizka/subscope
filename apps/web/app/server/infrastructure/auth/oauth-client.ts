import { JoseKey } from "@atproto/jwk-jose";
import { Client } from "@atproto/lex";
import {
  NodeOAuthClient,
  type NodeSavedSessionStore,
  type NodeSavedStateStore,
  OAuthCallbackError,
  requestLocalLock,
} from "@atproto/oauth-client-node";
import type { ILoggerManager } from "@repo/common/interface";
import { z } from "zodV4";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { Env } from "@/app/server/env";

const issuerSchema = z.object({ issuer: z.string() });

const tokenInfoSchema = z.object({ scope: z.string() });

const stateSchema = z.object({
  returnTo: z.string().optional(),
});

const parseState = (state: string | null | undefined) =>
  stateSchema.parse(JSON.parse(state ?? "{}"));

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
    | "APPVIEW_DID"
    | "PRIVATE_KEY_ES256_B64"
    | "ATPROTO_PLC_URL"
    | "ATPROTO_HANDLE_RESOLVER_URL"
    | "BLUESKY_ENTRYWAY_URL"
  >;
}): Promise<IOAuthClient> => {
  const appviewAud = encodeURIComponent(`${env.APPVIEW_DID}#bsky_appview`);
  const scopes = [
    "atproto",
    "repo?collection=app.bsky.feed.post&collection=app.bsky.feed.threadgate&collection=app.bsky.feed.like&collection=app.bsky.feed.repost&collection=app.bsky.graph.follow&collection=app.bsky.graph.listitem&action=create&action=delete",
    "repo:app.bsky.graph.list",
    "repo:app.bsky.actor.profile?action=create&action=update",
    "blob:image/*",
    `include:me.subsco.authFull?aud=${appviewAud}`,
    `include:app.bsky.authViewAll?aud=${appviewAud}`,
  ];
  const scope = scopes.join(" ");
  const readonlyScope = scopes
    .filter((value) => !/^(repo|blob)/.test(value))
    .join(" ");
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

  const createAgent = (session: ConstructorParameters<typeof Client>[0]) =>
    new Client(session, { service: `${env.APPVIEW_DID}#bsky_appview` });

  const authorize: IOAuthClient["authorize"] = async (
    identifier,
    { readonly = false, ...state } = {},
  ) => {
    const url = await client.authorize(identifier, {
      scope: readonly ? readonlyScope : scope,
      state: JSON.stringify(state),
    });
    return url.toString();
  };

  return {
    authorize,
    authorizeWithBluesky: (options) =>
      authorize(env.BLUESKY_ENTRYWAY_URL, options),
    async callback(params) {
      try {
        const { session, state } = await client.callback(params);
        return { client: createAgent(session), state: parseState(state) };
      } catch (e) {
        if (!(e instanceof OAuthCallbackError)) throw e;
        const level =
          e.params.get("error") === "access_denied" ? "info" : "error";
        logger[level](e, "OAuth callback failed");
        return { client: null, state: parseState(e.state) };
      }
    },
    async restore(did) {
      try {
        return createAgent(await client.restore(did));
      } catch (e) {
        logger.warn(e, "Failed to restore OAuth session");
        return null;
      }
    },
    async revoke(did) {
      try {
        await client.revoke(did);
      } catch (e) {
        logger.warn(e, "Failed to revoke OAuth session");
        await oauthSessionStore.del(did);
      }
    },
    async canWrite(did) {
      const session = await client.restore(did);
      const { scope } = tokenInfoSchema.parse(await session.getTokenInfo());
      return scope.split(" ").some((value) => value.startsWith("repo"));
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
