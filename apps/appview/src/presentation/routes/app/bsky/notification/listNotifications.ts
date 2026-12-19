import { type LexRouter, LexServerError } from "@atproto/lex-server";
import listNotifications from "@repo/client/app/bsky/notification/listNotifications";

import type { ListNotificationsUseCase } from "../../../../../application/use-cases/notification/list-notifications-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";

export class ListNotifications {
  constructor(
    private readonly authVerifierMiddleware: AuthVerifierMiddleware,
    private readonly listNotificationsUseCase: ListNotificationsUseCase,
  ) {}

  handle(router: LexRouter) {
    router.add(listNotifications, {
      auth: (ctx) => this.authVerifierMiddleware.loginRequired(ctx),
      handler: async ({ params, credentials }) => {
        if (params.seenAt) {
          throw new LexServerError(400, {
            error: "InvalidRequest",
            message: "The seenAt parameter is unsupported",
          });
        }
        const body = await this.listNotificationsUseCase.execute({
          viewerDid: credentials.did,
          limit: params.limit,
          cursor: params.cursor,
          reasons: params.reasons,
        });
        return { body };
      },
    });
  }
}
