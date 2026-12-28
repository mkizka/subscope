import type { LexRouter } from "@atproto/lex-server";
import { AtUri } from "@atproto/syntax";
import getPosts from "@repo/client/app/bsky/feed/getPosts";

import type { AtUriService } from "../../../../../application/service/at-uri-service.js";
import type { GetPostsUseCase } from "../../../../../application/use-cases/feed/get-posts-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../../presentation/middleware/auth-verifier-middleware.js";
import {
  formatLabelerHeader,
  parseLabelerHeader,
} from "../../../../labelers-header.js";

export class GetPosts {
  constructor(
    private readonly deps: {
      getPostsUseCase: GetPostsUseCase;
      atUriService: AtUriService;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(getPosts, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid, request }) => {
        const labelers = parseLabelerHeader(
          request.headers.get("atproto-accept-labelers"),
        );
        const uris = await this.deps.atUriService.resolveHostnames(
          params.uris.map((uri) => new AtUri(uri)),
        );
        const posts = await this.deps.getPostsUseCase.execute(uris, {
          viewerDid,
          labelerDids: labelers?.map(({ did }) => did),
        });
        return {
          headers: labelers
            ? { "atproto-content-labelers": formatLabelerHeader(labelers) }
            : undefined,
          body: { posts },
        };
      },
    });
  }
}
