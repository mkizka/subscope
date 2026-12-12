import type { TransactionContext } from "@repo/common/interface";

export interface AccountStats {
  accountDid: string;
  followsCount: number;
  followersCount: number;
  postsCount: number;
}

export interface AccountStatsDelta {
  accountDid: string;
  field: "followsCount" | "followersCount" | "postsCount";
  delta: 1 | -1;
}

export interface IAccountStatsRepository {
  save: (
    params:
      | { ctx: TransactionContext; stats: AccountStats }
      | { ctx: TransactionContext; deltas: AccountStatsDelta[] },
  ) => Promise<void>;
}
