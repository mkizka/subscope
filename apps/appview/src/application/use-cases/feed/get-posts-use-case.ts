import type { $Typed } from "@atproto/lex";
import type * as AppBskyFeedDefs from "@repo/client/app/bsky/feed/defs";

import type { ResolvedAtUri } from "../../service/at-uri-service.js";
import type { PostViews } from "../../views/post-views.js";
import type { ViewContextFactory, Viewer } from "../../views/view-context.js";

export class GetPostsUseCase {
  constructor(
    private readonly viewContextFactory: ViewContextFactory,
    private readonly postViews: PostViews,
  ) {}

  async execute(
    uris: ResolvedAtUri[],
    viewer: Viewer,
  ): Promise<$Typed<AppBskyFeedDefs.PostView>[]> {
    const ctx = this.viewContextFactory.create(viewer);
    const posts = await Promise.all(
      uris.map((uri) => this.postViews.postView(uri.toString(), ctx)),
    );
    return posts.filter((post) => post !== undefined);
  }
}
