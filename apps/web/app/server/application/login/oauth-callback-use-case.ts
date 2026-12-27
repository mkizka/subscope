import type { ILoggerManager } from "@repo/common/interface";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";
import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

type OAuthCallbackResult =
  { did: string; returnTo?: string } | { did: null; returnTo?: string };

export const oauthCallbackUseCaseFactory = ({
  oauthClient,
  subscopeFetcher,
  subscopeWriter,
  loggerManager,
}: {
  oauthClient: IOAuthClient;
  subscopeFetcher: ISubscopeFetcher;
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

      let initialized;
      try {
        initialized = await subscopeFetcher.isInitialized();
      } catch (e) {
        logger.error(e, "Failed to check server setup status");
        return failed;
      }

      try {
        if (!initialized) {
          await subscopeWriter.registerAdmin(did);
        }
      } catch (e) {
        logger.error(e, "Admin registration failed");
        return failed;
      }

      try {
        const { mode } = await subscopeFetcher.getRegistrationPolicy();
        const isMember = await subscopeFetcher.isMember(did);
        if (mode !== "inviteCode" && !isMember) {
          const result = await subscopeWriter.subscribe(did);
          if (result === "failed") return failed;
        }
      } catch (e) {
        logger.error(e, "Account registration failed");
        return failed;
      }

      return { did, returnTo };
    },
  };
};
