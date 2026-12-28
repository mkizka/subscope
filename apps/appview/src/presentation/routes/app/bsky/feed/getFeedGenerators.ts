import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getFeedGenerators from "@repo/client/app/bsky/feed/getFeedGenerators";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetFeedGeneratorsUseCase } from "../../../../../application/use-cases/feed/get-feed-generators-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../middleware/auth-verifier-middleware.js";

export class GetFeedGenerators {
  constructor(
    private readonly deps: {
      getFeedGeneratorsUseCase: GetFeedGeneratorsUseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getFeedGenerators, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const uris = await this.deps.atUriService.resolveHostnames(
          params.feeds.map((uri) => new AtUri(uri)),
        );
        const feeds = await this.deps.getFeedGeneratorsUseCase.execute(uris, {
          viewerDid,
        });
        return { body: { feeds } };
      },
    });
  }
}
