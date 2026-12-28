import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getQuotes from "@repo/client/app/bsky/feed/getQuotes";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetQuotesUseCase } from "../../../../../application/use-cases/feed/get-quotes-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../middleware/auth-verifier-middleware.js";

export class GetQuotes {
  constructor(
    private readonly deps: {
      getQuotesUseCase: GetQuotesUseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getQuotes, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const uri = await this.deps.atUriService.resolveHostname(
          new AtUri(params.uri),
        );
        const result = await this.deps.getQuotesUseCase.execute(
          { ...params, uri: uri.toString() },
          { viewerDid },
        );
        return { body: result };
      },
    });
  }
}
