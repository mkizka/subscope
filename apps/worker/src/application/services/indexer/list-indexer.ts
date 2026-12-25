import type { AfterCommitContext } from "@repo/common/interface";

import type { IRegistrationQuery } from "../../../domain/interfaces/registration-query.js";
import { List } from "../../../domain/list.js";
import type { Origin } from "../../../domain/origin.js";
import type { Record } from "../../../domain/record.js";
import { storagePolicy } from "../../../domain/services/storage-policy.js";
import type { IListRepository } from "../../interfaces/repositories/list-repository.js";
import type { IRecordIndexer } from "../../interfaces/services/record-indexer.js";
import type { RecordSaveService } from "../record-save-service.js";
import type { RelatedRecordService } from "../related-record-service.js";

export class ListIndexer implements IRecordIndexer {
  constructor(
    private readonly deps: {
      listRepository: IListRepository;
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
    const list = List.fromRecord(record);
    const relation = await this.deps.registrationQuery.findMemberRelation(ctx, {
      accountDid: record.uri.did,
      addresseeDids: [],
    });
    const saves = storagePolicy.saves({
      origin,
      record: { reachesFollowers: false },
      relation,
    });
    if (!saves) {
      return false;
    }
    await this.deps.recordSaveService.save({ ctx, record });
    await this.deps.relatedRecordService.requestFor({
      ctx,
      origin,
      record: list,
      relation,
    });
    await this.deps.listRepository.save({ ctx, list });
    return true;
  }
}
