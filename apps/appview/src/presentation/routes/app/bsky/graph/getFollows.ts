import { type LexRouter, LexServerError } from "@atproto/lex-server";
import getFollows from "@repo/client/app/bsky/graph/getFollows";

import type { GetFollowsUseCase } from "../../../../../application/use-cases/graph/get-follows-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";
import type { HandleMiddleware } from "../../../../../presentation/middleware/handle-middleware.js";

export class GetFollows {
  constructor(
    private readonly deps: {
      getFollowsUseCase: GetFollowsUseCase;
      handleMiddleware: HandleMiddleware;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getFollows, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const accountDid = await this.deps.handleMiddleware.resolveHandleOrDid(
          params.actor,
        );

        const result = await this.deps.getFollowsUseCase.execute({
          accountDid,
          viewerDid,
          limit: params.limit,
          cursor: params.cursor,
        });
        if (!result) {
          throw new LexServerError(400, {
            error: "InvalidRequest",
            message: "Profile not found",
          });
        }
        return {
          body: result,
        };
      },
    });
  }
}
