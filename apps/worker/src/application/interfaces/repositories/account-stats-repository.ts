import type { TransactionContext } from "@repo/common/interface";

export interface AccountStatsDelta {
  accountDid: string;
  field: "followsCount" | "followersCount" | "postsCount";
  delta: 1 | -1;
}

export interface IAccountStatsRepository {
  save: (params: {
    ctx: TransactionContext;
    deltas: AccountStatsDelta[];
  }) => Promise<void>;
}
