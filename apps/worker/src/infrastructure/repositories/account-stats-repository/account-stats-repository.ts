import type { TransactionContext } from "@repo/common/interface";
import { schema } from "@repo/db";
import { eq, sql } from "drizzle-orm";

import type {
  AccountStats,
  AccountStatsDelta,
  IAccountStatsRepository,
} from "../../../application/interfaces/repositories/account-stats-repository.js";

export class AccountStatsRepository implements IAccountStatsRepository {
  async save(
    params:
      | { ctx: TransactionContext; stats: AccountStats }
      | { ctx: TransactionContext; deltas: AccountStatsDelta[] },
  ) {
    if ("stats" in params) {
      await this.saveStats(params);
    } else {
      await this.saveDeltas(params);
    }
  }

  private async saveStats({
    ctx,
    stats,
  }: {
    ctx: TransactionContext;
    stats: AccountStats;
  }) {
    await ctx.db
      .insert(schema.accountStats)
      .values(stats)
      .onConflictDoUpdate({
        target: schema.accountStats.accountDid,
        set: {
          followsCount: stats.followsCount,
          followersCount: stats.followersCount,
          postsCount: stats.postsCount,
        },
      });
  }

  private async saveDeltas({
    ctx,
    deltas,
  }: {
    ctx: TransactionContext;
    deltas: AccountStatsDelta[];
  }) {
    const sorted = deltas.toSorted((a, b) =>
      a.accountDid.localeCompare(b.accountDid),
    );
    for (const { accountDid, field, delta } of sorted) {
      const set = { [field]: sql`${schema.accountStats[field]} + ${delta}` };
      if (delta < 0) {
        await ctx.db
          .update(schema.accountStats)
          .set(set)
          .where(eq(schema.accountStats.accountDid, accountDid));
        continue;
      }
      await ctx.db
        .insert(schema.accountStats)
        .values({ accountDid, [field]: delta })
        .onConflictDoUpdate({ target: schema.accountStats.accountDid, set });
    }
  }
}
