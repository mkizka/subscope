import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getListFeed from "@repo/client/app/bsky/feed/getListFeed";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetListFeedUseCase } from "../../../../../application/use-cases/feed/get-list-feed-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";
import type { RepoRevMiddleware } from "../../../../../presentation/middleware/repo-rev-middleware.js";

export class GetListFeed {
  constructor(
    private readonly deps: {
      getListFeedUseCase: GetListFeedUseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
      repoRevMiddleware: RepoRevMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getListFeed, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        const listUri = await this.deps.atUriService.resolveHostname(
          new AtUri(params.list),
        );
        const body = await this.deps.getListFeedUseCase.execute({
          listUri,
          limit: params.limit,
          cursor: params.cursor,
          viewerDid,
        });
        return {
          headers: await this.deps.repoRevMiddleware.headers(viewerDid),
          body,
        };
      },
    });
  }
}
