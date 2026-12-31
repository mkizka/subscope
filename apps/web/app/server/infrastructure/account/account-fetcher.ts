import type {
  ProfileView,
  ProfileViewDetailed,
} from "@repo/client/app/bsky/actor/defs";
import getProfile from "@repo/client/app/bsky/actor/getProfile";
import searchActors from "@repo/client/app/bsky/actor/searchActors";
import searchActorsTypeahead from "@repo/client/app/bsky/actor/searchActorsTypeahead";
import type { FeedViewPost } from "@repo/client/app/bsky/feed/defs";
import getActorLikes from "@repo/client/app/bsky/feed/getActorLikes";
import getAuthorFeed from "@repo/client/app/bsky/feed/getAuthorFeed";
import getFollowers from "@repo/client/app/bsky/graph/getFollowers";
import getFollows from "@repo/client/app/bsky/graph/getFollows";
import getKnownFollowers from "@repo/client/app/bsky/graph/getKnownFollowers";
import verifyAccess from "@repo/client/me/subsco/admin/verifyAccess";

import type {
  AccountDto,
  ProfileDto,
} from "@/app/server/application/dto/account";
import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import { toTimelinePost } from "@/app/server/infrastructure/timeline/timeline-fetcher";

const filters = {
  posts: "posts_and_author_threads",
  replies: "posts_and_replies_only",
  media: "posts_with_media",
  video: "posts_with_video",
} as const;

const withReplyParents = (feed: FeedViewPost[]) => {
  const seen = new Set(feed.map(({ post }) => post.uri));
  return feed.flatMap((item) => {
    const parent = item.reply?.parent;
    if (!parent || !("record" in parent) || seen.has(parent.uri)) {
      return [toTimelinePost(item)];
    }
    seen.add(parent.uri);
    return [toTimelinePost({ post: parent }), toTimelinePost(item)];
  });
};

export const toAccount = (
  profile: Pick<
    ProfileView,
    "did" | "handle" | "displayName" | "avatar" | "labels" | "description"
  >,
): AccountDto => ({
  did: profile.did,
  handle: profile.handle,
  displayName: profile.displayName,
  avatarUrl: profile.avatar,
  labels: profile.labels?.map(({ val }) => val),
  description: profile.description,
});

const toProfile = (profile: ProfileViewDetailed): ProfileDto => ({
  ...toAccount(profile),
  did: profile.did,
  bannerUrl: profile.banner,
  links: profile.links?.map(({ uri, url, title, icon }) => ({
    uri,
    url,
    title,
    iconUrl: icon,
  })),
  followsCount: profile.followsCount ?? 0,
  followersCount: profile.followersCount ?? 0,
  viewerFollowing: profile.viewer?.following,
  viewerFollowedBy: !!profile.viewer?.followedBy,
  knownFollowers: profile.viewer?.knownFollowers && {
    count: profile.viewer.knownFollowers.count,
    followers: profile.viewer.knownFollowers.followers.map(toAccount),
  },
});

export const accountFetcherFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IAccountFetcher => {
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("OAuth session not found");
    return agent;
  };
  return {
    async findProfile(did, account) {
      const agent = await restore(did);
      return toProfile(await agent.call(getProfile, { actor: account }));
    },
    async findPosts(did, { account, tab, cursor }) {
      const agent = await restore(did);
      const { feed, cursor: next } =
        tab === "likes"
          ? await agent.call(getActorLikes, {
              actor: account,
              limit: 20,
              cursor,
            })
          : await agent.call(getAuthorFeed, {
              actor: account,
              limit: 20,
              cursor,
              filter: filters[tab],
              includePins: tab === "posts",
            });
      return {
        posts:
          tab === "replies" ? withReplyParents(feed) : feed.map(toTimelinePost),
        cursor: next,
      };
    },
    async findFollowList(did, { account, kind, cursor }) {
      const agent = await restore(did);
      const params = { actor: account, limit: 50, cursor };
      const res =
        kind === "follows"
          ? await agent.call(getFollows, params)
          : await agent.call(getFollowers, params);
      const accounts = "follows" in res ? res.follows : res.followers;
      return {
        accounts: accounts.map(toAccount),
        cursor: res.cursor,
      };
    },
    async findKnownFollowers(did, { account, cursor }) {
      const agent = await restore(did);
      const res = await agent.call(getKnownFollowers, {
        actor: account,
        limit: 50,
        cursor,
      });
      return {
        accounts: res.followers.map(toAccount),
        cursor: res.cursor,
      };
    },
    async isAdmin(did) {
      const agent = await restore(did);
      const { status } = await agent.call(verifyAccess);
      return status === "authorized";
    },
    async searchActors(did, { q, cursor }) {
      const agent = await restore(did);
      const res = await agent.call(searchActors, { q, cursor });
      return { accounts: res.actors.map(toAccount), cursor: res.cursor };
    },
    async searchActorsTypeahead(did, q) {
      const agent = await restore(did);
      const { actors } = await agent.call(searchActorsTypeahead, {
        q,
        limit: 8,
      });
      return actors.map(toAccount);
    },
  };
};
