import { asAtUriString } from "@atproto/syntax";
import getPosts from "@repo/client/app/bsky/feed/getPosts";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { IPostFetcher } from "@/app/server/application/interfaces/post-fetcher";

export const postFetcherFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IPostFetcher => ({
  async exists(did, uri) {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("OAuth session not found");
    const { posts } = await agent
      .call(getPosts, { uris: [asAtUriString(uri)] })
      .catch(() => ({ posts: [] }));
    return posts.length > 0;
  },
});
