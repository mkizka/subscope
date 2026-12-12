import type { TransactionContext } from "@repo/common/interface";
import { schema } from "@repo/db";
import { count, eq } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

import type { IAccountStatsQuery } from "../../../application/interfaces/queries/account-stats-query.js";

export class AccountStatsQuery implements IAccountStatsQuery {
  async countStats({
    ctx,
    accountDid,
  }: {
    ctx: TransactionContext;
    accountDid: string;
  }) {
    const countBy = async (table: PgTable, column: PgColumn) => {
      const [row] = await ctx.db
        .select({ count: count() })
        .from(table)
        .where(eq(column, accountDid));
      return row?.count ?? 0;
    };

    const [followsCount, followersCount, postsCount] = await Promise.all([
      countBy(schema.follows, schema.follows.accountDid),
      countBy(schema.follows, schema.follows.subjectDid),
      countBy(schema.posts, schema.posts.accountDid),
    ]);
    return { accountDid, followsCount, followersCount, postsCount };
  }

  async countMemberStats(ctx: TransactionContext) {
    const member = schema.registrations.accountDid;
    return await ctx.db
      .select({
        accountDid: member,
        followsCount: ctx.db.$count(
          schema.follows,
          eq(schema.follows.accountDid, member),
        ),
        followersCount: ctx.db.$count(
          schema.follows,
          eq(schema.follows.subjectDid, member),
        ),
        postsCount: ctx.db.$count(
          schema.posts,
          eq(schema.posts.accountDid, member),
        ),
      })
      .from(schema.registrations);
  }
}
