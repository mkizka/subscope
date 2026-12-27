import { isDid } from "@atproto/did";
import type { LexRouter } from "@atproto/lex-server";
import searchPosts from "@repo/client/app/bsky/feed/searchPosts";
import { isHandle } from "@repo/common/domain";

import type { SearchPostsUseCase } from "../../../../../application/use-cases/feed/search-posts-use-case.js";
import type { AuthVerifierMiddleware } from "../../../../middleware/auth-verifier-middleware.js";
import type { HandleMiddleware } from "../../../../middleware/handle-middleware.js";

export class SearchPosts {
  constructor(
    private readonly deps: {
      searchPostsUseCase: SearchPostsUseCase;
      handleMiddleware: HandleMiddleware;
      authVerifierMiddleware: AuthVerifierMiddleware;
    },
  ) {}

  handle(router: LexRouter) {
    router.add(searchPosts, {
      auth: (ctx) => this.deps.authVerifierMiddleware.optionalAuth(ctx),
      handler: async ({ params, credentials: viewerDid }) => {
        let author: string | undefined = params.author;
        const words = params.q.split(/\s+/).filter((word) => {
          if (!word.startsWith("from:")) return true;
          author = word.slice("from:".length);
          return false;
        });
        const authorDids =
          author === "me"
            ? viewerDid
              ? [viewerDid]
              : []
            : author && (isDid(author) || isHandle(author))
              ? await this.deps.handleMiddleware.resolveHandleOrDids([author])
              : [];
        if (author && !authorDids.length) {
          return { body: { posts: [] } };
        }
        const result = await this.deps.searchPostsUseCase.execute(
          {
            q: words.join(" "),
            authorDids: authorDids.length ? authorDids : undefined,
            limit: params.limit,
            cursor: params.cursor,
          },
          { viewerDid },
        );
        return { body: result };
      },
    });
  }
}
