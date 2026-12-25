import type { AfterCommitContext } from "@repo/common/interface";

import type { IRegistrationQuery } from "../../../domain/interfaces/registration-query.js";
import type { Origin } from "../../../domain/origin.js";
import type { Record } from "../../../domain/record.js";
import { Repost } from "../../../domain/repost.js";
import { storagePolicy } from "../../../domain/services/storage-policy.js";
import type { IFeedItemRepository } from "../../interfaces/repositories/feed-item-repository.js";
import type { IRepostRepository } from "../../interfaces/repositories/repost-repository.js";
import type { IRecordIndexer } from "../../interfaces/services/record-indexer.js";
import type { NotificationService } from "../notification-service.js";
import type { RecordSaveService } from "../record-save-service.js";
import type { RelatedRecordService } from "../related-record-service.js";
import type { StatsService } from "../stats-service.js";

export class RepostIndexer implements IRecordIndexer {
  constructor(
    private readonly deps: {
      repostRepository: IRepostRepository;
      feedItemRepository: IFeedItemRepository;
      registrationQuery: IRegistrationQuery;
      recordSaveService: RecordSaveService;
      notificationService: NotificationService;
      relatedRecordService: RelatedRecordService;
      statsService: StatsService;
    },
  ) {}

  async index({
    ctx,
    record,
    origin,
  }: {
    ctx: AfterCommitContext;
    record: Record;
    origin: Origin;
  }) {
    const repost = Repost.fromRecord(record);
    const relation = await this.deps.registrationQuery.findMemberRelation(ctx, {
      accountDid: record.uri.did,
      addresseeDids: repost.addresseeDids,
    });
    const saves = storagePolicy.saves({ origin, record: repost, relation });
    if (!saves) {
      return false;
    }

    await this.deps.recordSaveService.save({ ctx, record });
    await this.deps.relatedRecordService.requestFor({
      ctx,
      origin,
      record: repost,
      relation,
    });
    await this.deps.repostRepository.save({ ctx, repost });
    await this.deps.feedItemRepository.save({ ctx, feedItem: repost.feedItem });

    await this.deps.notificationService.notify({
      ctx,
      origin,
      notifications: () => [repost.notification],
    });
    this.deps.statsService.recount({ ctx, posts: [repost.subject] });
    return true;
  }

  afterDelete({ ctx, record }: { ctx: AfterCommitContext; record: Record }) {
    const repost = Repost.fromRecord(record);
    this.deps.statsService.recount({ ctx, posts: [repost.subject] });
  }
}
