import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getPostThreadV2 from "@repo/client/app/bsky/unspecced/getPostThreadV2";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetPostThreadV2UseCase } from "../../../../../application/use-cases/feed/get-post-thread-v2-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";

export class GetPostThreadV2 {
  constructor(
    private readonly deps: {
      getPostThreadV2UseCase: GetPostThreadV2UseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getPostThreadV2, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const uri = await this.deps.atUriService.resolveHostname(
          new AtUri(params.anchor),
        );
        const body = await this.deps.getPostThreadV2UseCase.execute({
          uri,
          above: params.above,
          below: params.below,
          branchingFactor: params.branchingFactor,
          sort: params.sort,
          viewerDid,
        });
        return { body };
      },
    });
  }
}
