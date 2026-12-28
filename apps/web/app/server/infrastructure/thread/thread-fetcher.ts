import {
  type ThreadViewPost,
  threadViewPost,
} from "@repo/client/app/bsky/feed/defs";
import getLikes from "@repo/client/app/bsky/feed/getLikes";
import getPostThread from "@repo/client/app/bsky/feed/getPostThread";
import getQuotes from "@repo/client/app/bsky/feed/getQuotes";
import getRepostedBy from "@repo/client/app/bsky/feed/getRepostedBy";
import threadgate from "@repo/client/app/bsky/feed/threadgate";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { IThreadFetcher } from "@/app/server/application/interfaces/thread-fetcher";
import { toAccount } from "@/app/server/infrastructure/account/account-fetcher";
import { toTimelinePost } from "@/app/server/infrastructure/timeline/timeline-fetcher";

export const threadFetcherFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IThreadFetcher => {
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("OAuth session not found");
    return agent;
  };
  return {
    async findReactors(did, { uri, kind, cursor }) {
      const agent = await restore(did);
      if (kind === "liked-by") {
        const res = await agent.call(getLikes, { uri, cursor });
        return {
          accounts: res.likes.map(({ actor }) => toAccount(actor)),
          cursor: res.cursor,
        };
      }
      const res = await agent.call(getRepostedBy, { uri, cursor });
      return { accounts: res.repostedBy.map(toAccount), cursor: res.cursor };
    },
    async findQuotes(did, { uri, cursor }) {
      const agent = await restore(did);
      const { posts, cursor: next } = await agent.call(getQuotes, {
        uri,
        cursor,
      });
      return {
        posts: posts.map((post) => toTimelinePost({ post })),
        cursor: next,
      };
    },
    async findThread(did, uri) {
      const agent = await restore(did);
      const { thread } = await agent.call(getPostThread, { uri });
      if (!threadViewPost.matches(thread)) {
        return null;
      }
      const ancestors: ThreadViewPost[] = [];
      for (let p = thread.parent; threadViewPost.matches(p); p = p.parent) {
        ancestors.unshift(p);
      }
      const gate = (ancestors[0] ?? thread).post.threadgate?.record;
      const hiddenReplies = new Set(
        threadgate.matches(gate) ? gate.hiddenReplies : [],
      );
      const visible = (r: unknown): r is ThreadViewPost =>
        threadViewPost.matches(r) &&
        (r.post.author.did === did || !hiddenReplies.has(r.post.uri));
      const replies = (thread.replies ?? []).filter(visible).map((reply) => {
        const chain: ThreadViewPost[] = [];
        for (let p: unknown = reply; visible(p); p = p.replies?.find(visible)) {
          chain.push(p);
        }
        return chain;
      });
      return {
        ancestors: ancestors.map(({ post }) => toTimelinePost({ post })),
        post: toTimelinePost({ post: thread.post }),
        replies: replies.map((chain) =>
          chain.map(({ post }) => toTimelinePost({ post })),
        ),
      };
    },
  };
};
