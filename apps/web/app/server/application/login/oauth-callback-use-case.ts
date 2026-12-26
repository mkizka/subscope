import type { ILoggerManager } from "@repo/common/interface";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";
import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

type OAuthCallbackResult =
  | { did: string; invalidInviteCode: boolean; returnTo?: string }
  | {
      error:
        | "oauth_callback_failed"
        | "setup_status_check_failed"
        | "admin_registration_failed"
        | "registration_failed";
    };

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
      let did;
      let inviteCode;
      let returnTo;
      try {
        const { client, state } = await oauthClient.callback(params);
        did = client.assertDid;
        ({ inviteCode, returnTo } = state);
      } catch (e) {
        logger.error(e, "OAuth callback failed");
        return { error: "oauth_callback_failed" };
      }

      let initialized;
      try {
        initialized = await subscopeFetcher.isInitialized();
      } catch (e) {
        logger.error(e, "Failed to check server setup status");
        return { error: "setup_status_check_failed" };
      }

      try {
        if (!initialized) {
          await subscopeWriter.registerAdmin(did);
        }
      } catch (e) {
        logger.error(e, "Admin registration failed");
        return { error: "admin_registration_failed" };
      }

      if (initialized && inviteCode) {
        const result = await subscopeWriter.subscribe(did, inviteCode);
        if (result === "failed") {
          return { error: "registration_failed" };
        }
        return { did, invalidInviteCode: result === "invalidInviteCode" };
      }

      return { did, invalidInviteCode: false, returnTo };
    },
  };
};
