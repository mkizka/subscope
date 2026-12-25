import type { Did } from "@atproto/did";
import type { ITransactionManager } from "@repo/common/interface";

import { AccountKind } from "../../../domain/account-kind.js";
import type { AccountRoster } from "../../../domain/account-roster.js";
import type { IRegistrationQuery } from "../../../domain/interfaces/registration-query.js";
import type { ILabelFetcher } from "../../interfaces/external/label-fetcher.js";
import type { IndexLabelService } from "../../services/index-label-service.js";
import type { TapRepoService } from "../../services/tap-repo-service.js";

export class SyncAccountKindUseCase {
  constructor(
    private readonly deps: {
      tapRepoService: TapRepoService;
      registrationQuery: IRegistrationQuery;
      accountRoster: AccountRoster;
      labelFetcher: ILabelFetcher;
      indexLabelService: IndexLabelService;
      transactionManager: ITransactionManager;
    },
  ) {}

  async execute({ did }: { did: Did }) {
    const relation = await this.deps.transactionManager.transaction((ctx) =>
      this.deps.registrationQuery.findMemberRelation(ctx, {
        accountDid: did,
        addresseeDids: [],
      }),
    );
    const kind = AccountKind.fromRelation(relation);
    if (kind.usesTap) {
      this.deps.accountRoster.set(did, kind);
      await this.deps.tapRepoService.add(did);
    } else {
      await this.deps.tapRepoService.remove(did);
      this.deps.accountRoster.set(did, kind);
    }
    if (kind.syncsLabels) {
      const labels = await this.deps.labelFetcher.fetchByAccount(did);
      await this.deps.transactionManager.transaction(async (ctx) => {
        for (const label of labels) {
          await this.deps.indexLabelService.index({ ctx, label });
        }
      });
    }
  }
}
