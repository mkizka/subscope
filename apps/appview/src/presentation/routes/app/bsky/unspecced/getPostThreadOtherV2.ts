import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getPostThreadOtherV2 from "@repo/client/app/bsky/unspecced/getPostThreadOtherV2";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetPostThreadOtherV2UseCase } from "../../../../../application/use-cases/feed/get-post-thread-other-v2-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";

export class GetPostThreadOtherV2 {
  constructor(
    private readonly deps: {
      getPostThreadOtherV2UseCase: GetPostThreadOtherV2UseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getPostThreadOtherV2, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const uri = await this.deps.atUriService.resolveHostname(
          new AtUri(params.anchor),
        );
        const body = await this.deps.getPostThreadOtherV2UseCase.execute({
          uri,
          viewerDid,
        });
        return { body };
      },
    });
  }
}
