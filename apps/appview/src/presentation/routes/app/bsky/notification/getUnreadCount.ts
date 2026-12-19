import { type LexRouter, LexServerError } from "@atproto/lex-server";
import getUnreadCount from "@repo/client/app/bsky/notification/getUnreadCount";

import type { GetUnreadCountUseCase } from "../../../../../application/use-cases/notification/get-unread-count-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";

export class GetUnreadCount {
  constructor(
    private readonly authVerifierMiddleware: AuthVerifierMiddleware,
    private readonly getUnreadCountUseCase: GetUnreadCountUseCase,
  ) {}

  handle(router: LexRouter) {
    router.add(getUnreadCount, {
      auth: (ctx) => this.authVerifierMiddleware.loginRequired(ctx),
      handler: async ({ credentials, params }) => {
        if (params.seenAt) {
          throw new LexServerError(400, {
            error: "InvalidRequest",
            message: "The seenAt parameter is unsupported",
          });
        }
        const count = await this.getUnreadCountUseCase.execute(credentials.did);
        return { body: { count } };
      },
    });
  }
}
