import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getLikes from "@repo/client/app/bsky/feed/getLikes";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetLikesUseCase } from "../../../../../application/use-cases/feed/get-likes-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../middleware/auth-verifier-middleware.js";

export class GetLikes {
  constructor(
    private readonly deps: {
      getLikesUseCase: GetLikesUseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getLikes, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const uri = await this.deps.atUriService.resolveHostname(
          new AtUri(params.uri),
        );
        const result = await this.deps.getLikesUseCase.execute(
          { ...params, uri: uri.toString() },
          { viewerDid },
        );
        return { body: result };
      },
    });
  }
}
