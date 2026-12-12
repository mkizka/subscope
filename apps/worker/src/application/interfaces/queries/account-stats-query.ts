import type { TransactionContext } from "@repo/common/interface";

import type { AccountStats } from "../repositories/account-stats-repository.js";

export interface IAccountStatsQuery {
  countMemberStats: (ctx: TransactionContext) => Promise<AccountStats[]>;
}
