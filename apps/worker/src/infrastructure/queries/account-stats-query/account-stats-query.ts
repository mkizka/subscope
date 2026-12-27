import { asDid } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";
import { schema } from "@repo/db";
import { eq } from "drizzle-orm";

import type { IAccountStatsQuery } from "../../../application/interfaces/queries/account-stats-query.js";

export class AccountStatsQuery implements IAccountStatsQuery {
  async countMemberStats(ctx: TransactionContext) {
    const member = schema.registrations.accountDid;
    const rows = await ctx.db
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
    return rows.map((row) => ({ ...row, accountDid: asDid(row.accountDid) }));
  }
}
