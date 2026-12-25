import type { Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import type { AfterCommitContext, IJobScheduler } from "@repo/common/interface";
import { isSupportedCollection } from "@repo/common/utils";

import type { MemberRelation } from "../../domain/member-relation.js";
import type { Origin } from "../../domain/origin.js";
import { storagePolicy } from "../../domain/services/storage-policy.js";
import type { IProfileQuery } from "../interfaces/queries/profile-query.js";
import type { IRecordQuery } from "../interfaces/queries/record-query.js";
import type { IAccountRepository } from "../interfaces/repositories/account-repository.js";

export class RelatedRecordService {
  constructor(
    private readonly deps: {
      recordQuery: IRecordQuery;
      profileQuery: IProfileQuery;
      accountRepository: IAccountRepository;
      jobScheduler: IJobScheduler;
    },
  ) {}

  async requestFor({
    ctx,
    origin,
    record,
    relation,
  }: {
    ctx: AfterCommitContext;
    origin: Origin;
    record: Parameters<typeof storagePolicy.recordsToFetch>[0]["record"];
    relation: MemberRelation;
  }) {
    const dids = storagePolicy.accountsToFetch({ record, relation });
    for (const did of dids) {
      await this.requestAccount({ ctx, origin, did });
    }
    const uris = storagePolicy.recordsToFetch({
      origin,
      record,
      relation,
    });
    for (const uri of uris) {
      await this.request({ ctx, origin, uri });
    }
  }

  async request({
    ctx,
    origin,
    uri,
  }: {
    ctx: AfterCommitContext;
    origin: Origin;
    uri: AtUri | null;
  }) {
    if (
      !uri ||
      !origin.canFetchRelated ||
      !isSupportedCollection(uri.collection)
    ) {
      return;
    }
    const saved = await this.deps.recordQuery.exists(ctx, uri);
    if (saved) {
      return;
    }
    ctx.afterCommit(() =>
      this.deps.jobScheduler.scheduleFetchRecord(uri, origin.jobOptions),
    );
  }

  async requestAccount({
    ctx,
    origin,
    did,
  }: {
    ctx: AfterCommitContext;
    origin: Origin;
    did: Did;
  }) {
    const { live } = origin.jobOptions;
    const account = await this.deps.accountRepository.find({ ctx, did });
    if (!account?.handle) {
      ctx.afterCommit(() =>
        this.deps.jobScheduler.scheduleResolveDid(did, { live }),
      );
    }
    const hasProfile = await this.deps.profileQuery.exists({
      ctx,
      accountDid: did,
    });
    if (!hasProfile) {
      const profileUri = AtUri.make(did, "app.bsky.actor.profile", "self");
      ctx.afterCommit(() =>
        this.deps.jobScheduler.scheduleFetchRecord(profileUri, {
          live,
          depth: 0,
        }),
      );
    }
  }
}
