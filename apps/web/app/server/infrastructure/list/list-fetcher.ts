import { AtUri } from "@atproto/syntax";
import getListFeed from "@repo/client/app/bsky/feed/getListFeed";
import type { ListView } from "@repo/client/app/bsky/graph/defs";
import getList from "@repo/client/app/bsky/graph/getList";
import getLists from "@repo/client/app/bsky/graph/getLists";
import getListsWithMembership from "@repo/client/app/bsky/graph/getListsWithMembership";

import type { ListDto } from "@/app/server/application/dto/list";
import type { IListFetcher } from "@/app/server/application/interfaces/list-fetcher";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import {
  isShownInFeed,
  toTimelinePost,
} from "@/app/server/infrastructure/timeline/timeline-fetcher";

const toList = (list: ListView): ListDto => ({
  uri: list.uri,
  rkey: new AtUri(list.uri).rkey,
  creatorDid: list.creator.did,
  name: list.name,
  description: list.description,
  avatarUrl: list.avatar,
});

export const listFetcherFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IListFetcher => {
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("OAuth session not found");
    return agent;
  };
  return {
    async findLists(did, { account, cursor }) {
      const agent = await restore(did);
      const { lists, cursor: next } = await agent.call(getLists, {
        actor: account,
        purposes: ["curatelist"],
        cursor,
      });
      return { lists: lists.map(toList), cursor: next };
    },
    async findList(did, { account, rkey }) {
      const agent = await restore(did);
      const { list } = await agent.call(getList, {
        list: AtUri.make(account, "app.bsky.graph.list", rkey).toString(),
        limit: 1,
      });
      return toList(list);
    },
    async findMembers(did, { listUri, cursor }) {
      const agent = await restore(did);
      const { items, cursor: next } = await agent.call(getList, {
        list: listUri,
        cursor,
      });
      return {
        members: items.map(({ uri, subject }) => ({
          listItemUri: uri,
          did: subject.did,
          handle: subject.handle,
          displayName: subject.displayName,
          avatarUrl: subject.avatar,
          labels: subject.labels?.map(({ val }) => val),
          description: subject.description,
        })),
        cursor: next,
      };
    },
    async findListsWithMembership(did, { subjectDid, cursor }) {
      const agent = await restore(did);
      const { listsWithMembership, cursor: next } = await agent.call(
        getListsWithMembership,
        { actor: subjectDid, purposes: ["curatelist"], cursor },
      );
      return {
        lists: listsWithMembership.map(({ list, listItem }) => ({
          ...toList(list),
          listItemUri: listItem?.uri,
        })),
        cursor: next,
      };
    },
    async findPosts(did, { listUri, cursor }) {
      const agent = await restore(did);
      const { feed, cursor: next } = await agent.call(getListFeed, {
        list: listUri,
        cursor,
      });
      return {
        posts: feed.filter(isShownInFeed).map(toTimelinePost),
        cursor: next,
      };
    },
  };
};
