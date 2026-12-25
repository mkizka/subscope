import type { AfterCommitContext } from "@repo/common/interface";

import type { IRegistrationQuery } from "../../../domain/interfaces/registration-query.js";
import type { Origin } from "../../../domain/origin.js";
import { Post } from "../../../domain/post.js";
import type { Record } from "../../../domain/record.js";
import type { GatePolicy } from "../../../domain/services/gate-policy.js";
import { storagePolicy } from "../../../domain/services/storage-policy.js";
import type { IPostQuery } from "../../interfaces/queries/post-query.js";
import type { IAccountStatsRepository } from "../../interfaces/repositories/account-stats-repository.js";
import type { IFeedItemRepository } from "../../interfaces/repositories/feed-item-repository.js";
import type { IPostRepository } from "../../interfaces/repositories/post-repository.js";
import type { IRecordIndexer } from "../../interfaces/services/record-indexer.js";
import type { NotificationService } from "../notification-service.js";
import type { RecordSaveService } from "../record-save-service.js";
import type { RelatedRecordService } from "../related-record-service.js";
import type { StatsService } from "../stats-service.js";

export class PostIndexer implements IRecordIndexer {
  constructor(
    private readonly deps: {
      postRepository: IPostRepository;
      feedItemRepository: IFeedItemRepository;
      postQuery: IPostQuery;
      registrationQuery: IRegistrationQuery;
      gatePolicy: GatePolicy;
      recordSaveService: RecordSaveService;
      notificationService: NotificationService;
      relatedRecordService: RelatedRecordService;
      statsService: StatsService;
      accountStatsRepository: IAccountStatsRepository;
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
    const post = Post.fromRecord(record);
    const relation = await this.deps.registrationQuery.findMemberRelation(ctx, {
      accountDid: record.uri.did,
      addresseeDids: post.addresseeDids,
    });
    const saves = storagePolicy.saves({ origin, record: post, relation });
    if (!saves) {
      return false;
    }

    const violatesEmbeddingRules =
      await this.deps.gatePolicy.violatesEmbeddingRules({ ctx, origin, post });
    if (violatesEmbeddingRules) {
      post.markEmbeddingRulesViolated();
    }
    const violatesThreadgate = await this.deps.gatePolicy.violatesThreadgate({
      ctx,
      origin,
      post,
    });
    if (violatesThreadgate) {
      post.markThreadgateViolated();
    }

    await this.deps.recordSaveService.save({ ctx, record });
    await this.deps.relatedRecordService.requestFor({
      ctx,
      origin,
      record: post,
      relation,
    });
    const inserted = await this.deps.postRepository.save({ ctx, post });
    if (inserted) {
      await this.deps.accountStatsRepository.save({
        ctx,
        deltas: [
          { accountDid: post.accountDid, field: "postsCount", delta: 1 },
        ],
      });
    }
    await this.deps.feedItemRepository.save({ ctx, feedItem: post.feedItem });

    await this.deps.notificationService.notify({
      ctx,
      origin,
      notifications: async () =>
        post.notifications(
          post.replyParent
            ? await this.deps.postQuery.findReplyAncestorUris({
                ctx,
                parentUri: post.replyParent.uri,
                limit: Post.replyNotificationDepth,
              })
            : [],
        ),
    });
    this.deps.statsService.recount({
      ctx,
      posts: [post.uri, ...post.statsTargets],
    });
    return true;
  }

  async afterDelete({
    ctx,
    record,
  }: {
    ctx: AfterCommitContext;
    record: Record;
  }) {
    const post = Post.fromRecord(record);
    this.deps.statsService.recount({ ctx, posts: post.statsTargets });
    await this.deps.accountStatsRepository.save({
      ctx,
      deltas: [{ accountDid: post.accountDid, field: "postsCount", delta: -1 }],
    });
  }
}
