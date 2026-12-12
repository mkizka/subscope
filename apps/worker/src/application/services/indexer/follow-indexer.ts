import type { AfterCommitContext, IJobScheduler } from "@repo/common/interface";

import { Follow } from "../../../domain/follow.js";
import type { Origin } from "../../../domain/origin.js";
import type { Record } from "../../../domain/record.js";
import type { StoragePolicy } from "../../../domain/services/storage-policy.js";
import type {
  AccountStatsDelta,
  IAccountStatsRepository,
} from "../../interfaces/repositories/account-stats-repository.js";
import type { IFollowRepository } from "../../interfaces/repositories/follow-repository.js";
import type { IRecordIndexer } from "../../interfaces/services/record-indexer.js";
import type { IndexAccountService } from "../index-account-service.js";
import type { NotificationService } from "../notification-service.js";
import type { RecordSaveService } from "../record-save-service.js";
import type { RelatedRecordService } from "../related-record-service.js";

const followStatsDeltas = (
  follow: Follow,
  delta: AccountStatsDelta["delta"],
): AccountStatsDelta[] => [
  { accountDid: follow.accountDid, field: "followsCount", delta },
  { accountDid: follow.subjectDid, field: "followersCount", delta },
];

export class FollowIndexer implements IRecordIndexer {
  constructor(
    private readonly deps: {
      followRepository: IFollowRepository;
      storagePolicy: StoragePolicy;
      indexAccountService: IndexAccountService;
      recordSaveService: RecordSaveService;
      notificationService: NotificationService;
      relatedRecordService: RelatedRecordService;
      accountStatsRepository: IAccountStatsRepository;
      jobScheduler: IJobScheduler;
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
    const follow = Follow.fromRecord(record);
    const saves = await this.deps.storagePolicy.saves({
      ctx,
      origin,
      record: follow,
    });
    if (!saves) {
      return false;
    }
    const tracksFollowee = await this.deps.storagePolicy.tracksFollowee(
      ctx,
      follow,
    );

    await this.deps.recordSaveService.save({ ctx, record });
    await this.deps.relatedRecordService.requestFor({
      ctx,
      origin,
      record: follow,
    });
    await this.deps.indexAccountService.upsert({ ctx, did: follow.subjectDid });
    const inserted = await this.deps.followRepository.save({ ctx, follow });
    if (inserted) {
      await this.deps.accountStatsRepository.save({
        ctx,
        deltas: followStatsDeltas(follow, 1),
      });
    }

    await this.deps.notificationService.notify({
      ctx,
      origin,
      notifications: () => [follow.notification],
    });
    if (tracksFollowee) {
      ctx.afterCommit(() =>
        this.deps.jobScheduler.scheduleSyncAccountKind(follow.subjectDid, {
          fromRegistration: false,
        }),
      );
    }
    return true;
  }

  async afterDelete({
    ctx,
    record,
  }: {
    ctx: AfterCommitContext;
    record: Record;
  }) {
    const follow = Follow.fromRecord(record);
    const tracksFollowee = await this.deps.storagePolicy.tracksFollowee(
      ctx,
      follow,
    );
    if (tracksFollowee) {
      ctx.afterCommit(() =>
        this.deps.jobScheduler.scheduleSyncAccountKind(follow.subjectDid, {
          fromRegistration: false,
        }),
      );
    }
    await this.deps.accountStatsRepository.save({
      ctx,
      deltas: followStatsDeltas(follow, -1),
    });
  }
}
