import type { TransactionContext } from "@repo/common/interface";
import { schema } from "@repo/db";
import { sql } from "drizzle-orm";

import type { IFollowRepository } from "../../../application/interfaces/repositories/follow-repository.js";
import type { Follow } from "../../../domain/follow.js";
import { sanitizeDate } from "../../utils/data-sanitizer.js";

export class FollowRepository implements IFollowRepository {
  async save({ ctx, follow }: { ctx: TransactionContext; follow: Follow }) {
    const { uri, indexedAt, ...rest } = follow;
    const data = {
      ...rest,
      createdAt: sanitizeDate(rest.createdAt),
    };
    const [row] = await ctx.db
      .insert(schema.follows)
      .values({ uri, indexedAt, ...data })
      .onConflictDoUpdate({ target: schema.follows.uri, set: data })
      .returning({ inserted: sql<boolean>`xmax = 0` });
    return row?.inserted ?? false;
  }
}
