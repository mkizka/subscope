import type { ILoggerManager } from "@repo/common/interface";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

type OAuthCallbackResult =
  { did: string; returnTo?: string } | { did: null; returnTo?: string };

export const oauthCallbackUseCaseFactory = ({
  oauthClient,
  subscopeWriter,
  loggerManager,
}: {
  oauthClient: IOAuthClient;
  subscopeWriter: ISubscopeWriter;
  loggerManager: ILoggerManager;
}) => {
  const logger = loggerManager.createLogger("oauthCallbackUseCase");
  return {
    async execute(params: URLSearchParams): Promise<OAuthCallbackResult> {
      const { client, state } = await oauthClient.callback(params);
      const { returnTo } = state;
      const failed = { did: null, returnTo };
      if (!client) return failed;
      const did = client.assertDid;

      const result = await subscopeWriter.subscribe(did);
      if (result === "failed") {
        logger.error({ did }, "Account registration failed");
        return failed;
      }

      return { did, returnTo };
    },
  };
};
