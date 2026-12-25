import type { Did } from "@atproto/did";
import type { AtUri } from "@atproto/syntax";

import { AccountKind } from "../account-kind.js";
import { Follow } from "../follow.js";
import { Like } from "../like.js";
import { ListItem } from "../list-item.js";
import type { MemberRelation } from "../member-relation.js";
import type { Origin } from "../origin.js";
import { Post } from "../post.js";
import { Profile } from "../profile.js";
import { Repost } from "../repost.js";

const LIKE_FETCH_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

type Saved =
  Post | Repost | Like | Follow | ListItem | Profile | { accountDid: Did };

export const storagePolicy = {
  saves({
    origin,
    record,
    relation,
  }: {
    origin: Origin;
    record: { reachesFollowers: boolean };
    relation: MemberRelation;
  }) {
    const kind = AccountKind.fromRelation(relation);
    return (
      origin.isFetched ||
      kind.isMember ||
      (record.reachesFollowers && kind.isTracked) ||
      relation.addressesMember
    );
  },

  recordsToFetch({
    origin,
    record,
    relation,
  }: {
    origin: Origin;
    record: Saved;
    relation: MemberRelation;
  }): AtUri[] {
    if (record instanceof Post) {
      const replyUris = origin.isFetched
        ? []
        : [record.replyParent?.uri, record.replyRoot?.uri];
      return [record.fetchableEmbedUri, ...replyUris].filter((uri) => !!uri);
    }
    if (record instanceof Repost) {
      return [record.subject];
    }
    if (record instanceof Profile) {
      return record.pinnedPost && !origin.isFetched ? [record.pinnedPost] : [];
    }
    if (record instanceof Like) {
      const isRecent =
        record.indexedAt.getTime() - record.createdAt.getTime() <=
        LIKE_FETCH_PERIOD_MS;
      return record.likesPost && relation.isMember && isRecent
        ? [record.subject]
        : [];
    }
    return [];
  },

  accountsToFetch({
    record,
    relation,
  }: {
    record: Saved;
    relation: MemberRelation;
  }): Did[] {
    if (
      relation.isMember &&
      (record instanceof Follow || record instanceof ListItem)
    ) {
      return [record.accountDid, record.subjectDid];
    }
    return [record.accountDid];
  },

  tracksFollowee(relation: MemberRelation) {
    return relation.isMember;
  },
};
