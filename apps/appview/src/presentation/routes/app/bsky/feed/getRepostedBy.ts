import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getRepostedBy from "@repo/client/app/bsky/feed/getRepostedBy";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetRepostedByUseCase } from "../../../../../application/use-cases/feed/get-reposted-by-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../middleware/auth-verifier-middleware.js";

export class GetRepostedBy {
  constructor(
    private readonly deps: {
      getRepostedByUseCase: GetRepostedByUseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getRepostedBy, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const uri = await this.deps.atUriService.resolveHostname(
          new AtUri(params.uri),
        );
        const result = await this.deps.getRepostedByUseCase.execute(
          { ...params, uri: uri.toString() },
          { viewerDid },
        );
        return { body: result };
      },
    });
  }
}
