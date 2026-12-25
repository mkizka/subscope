import type { AfterCommitContext } from "@repo/common/interface";

import type { IRegistrationQuery } from "../../../domain/interfaces/registration-query.js";
import type { Origin } from "../../../domain/origin.js";
import { Profile } from "../../../domain/profile.js";
import type { Record } from "../../../domain/record.js";
import { storagePolicy } from "../../../domain/services/storage-policy.js";
import type { IRecordQuery } from "../../interfaces/queries/record-query.js";
import type { IProfileRepository } from "../../interfaces/repositories/profile-repository.js";
import type { IRecordIndexer } from "../../interfaces/services/record-indexer.js";
import type { RecordSaveService } from "../record-save-service.js";
import type { RelatedRecordService } from "../related-record-service.js";

export class ProfileIndexer implements IRecordIndexer {
  constructor(
    private readonly deps: {
      profileRepository: IProfileRepository;
      recordQuery: IRecordQuery;
      registrationQuery: IRegistrationQuery;
      recordSaveService: RecordSaveService;
      relatedRecordService: RelatedRecordService;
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
    const profile = Profile.fromRecord(record);
    const relation = await this.deps.registrationQuery.findMemberRelation(ctx, {
      accountDid: record.uri.did,
      addresseeDids: [],
    });
    const saves =
      (await this.deps.recordQuery.exists(ctx, record.uri)) ||
      storagePolicy.saves({
        origin,
        record: { reachesFollowers: true },
        relation,
      });
    if (!saves) {
      return false;
    }
    await this.deps.recordSaveService.save({ ctx, record });
    await this.deps.relatedRecordService.requestFor({
      ctx,
      origin,
      record: profile,
      relation,
    });
    await this.deps.profileRepository.save({ ctx, profile });
    return true;
  }
}
