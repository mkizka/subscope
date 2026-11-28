import type { Did } from "@atproto/did";
import type { AtUri } from "@atproto/syntax";
import type { TransactionContext } from "@repo/common/interface";

import { AccountKind } from "../account-kind.js";
import { Follow } from "../follow.js";
import type { IRegistrationQuery } from "../interfaces/registration-query.js";
import { Like } from "../like.js";
import { ListItem } from "../list-item.js";
import type { Origin } from "../origin.js";
import { Post } from "../post.js";
import { Profile } from "../profile.js";
import { Repost } from "../repost.js";

type Addressed = {
  accountDid: Did;
  addresseeDids: Did[];
  reachesFollowers: boolean;
};

const LIKE_FETCH_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

type Saved =
  Post | Repost | Like | Follow | ListItem | Profile | { accountDid: Did };

export class StoragePolicy {
  constructor(private readonly registrationQuery: IRegistrationQuery) {}

  async saves({
    ctx,
    origin,
    record,
  }: {
    ctx: TransactionContext;
    origin: Origin;
    record: Addressed;
  }) {
    if (origin.isFetched) {
      return true;
    }
    const kind = await this.classify(ctx, record.accountDid);
    return (
      kind.isMember ||
      (record.reachesFollowers && kind.isTracked) ||
      (await this.registrationQuery.includesMember(ctx, record.addresseeDids))
    );
  }

  async classify(ctx: TransactionContext, did: Did) {
    const isMember = await this.registrationQuery.isMember(ctx, did);
    if (isMember) {
      return AccountKind.member();
    }
    const isFollowed = await this.registrationQuery.isFollowedByAnyServerMember(
      ctx,
      did,
    );
    return isFollowed ? AccountKind.tracked() : AccountKind.other();
  }

  async recordsToFetch({
    ctx,
    origin,
    record,
  }: {
    ctx: TransactionContext;
    origin: Origin;
    record: Saved;
  }): Promise<AtUri[]> {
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
      const likerIsMember = await this.registrationQuery.isMember(
        ctx,
        record.accountDid,
      );
      const isRecent =
        record.indexedAt.getTime() - record.createdAt.getTime() <=
        LIKE_FETCH_PERIOD_MS;
      return record.likesPost && likerIsMember && isRecent
        ? [record.subject]
        : [];
    }
    return [];
  }

  async accountsToFetch({
    ctx,
    record,
  }: {
    ctx: TransactionContext;
    record: Saved;
  }): Promise<Did[]> {
    if (record instanceof Follow || record instanceof ListItem) {
      const authorIsMember = await this.registrationQuery.isMember(
        ctx,
        record.accountDid,
      );
      if (authorIsMember) {
        return [record.accountDid, record.subjectDid];
      }
    }
    return [record.accountDid];
  }

  tracksFollowee(ctx: TransactionContext, follow: Follow) {
    return this.registrationQuery.isMember(ctx, follow.accountDid);
  }
}
