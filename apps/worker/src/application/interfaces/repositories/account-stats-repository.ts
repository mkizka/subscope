import type { Did } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";

export interface AccountStats {
  accountDid: Did;
  followsCount: number;
  followersCount: number;
  postsCount: number;
}

export interface AccountStatsDelta {
  accountDid: Did;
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
