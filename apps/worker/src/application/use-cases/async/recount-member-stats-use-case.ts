import type { ITransactionManager } from "@repo/common/interface";

import type { IAccountStatsQuery } from "../../interfaces/queries/account-stats-query.js";
import type { IAccountStatsRepository } from "../../interfaces/repositories/account-stats-repository.js";

export class RecountMemberStatsUseCase {
  constructor(
    private readonly deps: {
      accountStatsQuery: IAccountStatsQuery;
      accountStatsRepository: IAccountStatsRepository;
      transactionManager: ITransactionManager;
    },
  ) {}

  async execute() {
    await this.deps.transactionManager.transaction(async (ctx) => {
      const statsList = await this.deps.accountStatsQuery.countMemberStats(ctx);
      for (const stats of statsList) {
        await this.deps.accountStatsRepository.save({ ctx, stats });
      }
    });
  }
}
