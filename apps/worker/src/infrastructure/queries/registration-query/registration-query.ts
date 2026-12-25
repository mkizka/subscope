import type { Did } from "@atproto/did";
import { asDid } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";
import { required } from "@repo/common/utils";
import { schema } from "@repo/db";
import { eq, exists, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import type { IRegistrationQuery } from "../../../application/interfaces/queries/registration-query.js";

export class RegistrationQuery implements IRegistrationQuery {
  async filterMembers(ctx: TransactionContext, dids: string[]) {
    if (dids.length === 0) {
      return [];
    }
    const rows = await ctx.db
      .select({ did: schema.registrations.accountDid })
      .from(schema.registrations)
      .where(inArray(schema.registrations.accountDid, dids));
    return rows.map((row) => asDid(row.did));
  }

  async findMemberRelation(
    ctx: TransactionContext,
    { accountDid, addresseeDids }: { accountDid: Did; addresseeDids: Did[] },
  ) {
    const { registrations, follows } = schema;
    const author = ctx.db
      .select({ accountDid: registrations.accountDid })
      .from(registrations)
      .where(eq(registrations.accountDid, accountDid));
    const memberFollow = ctx.db
      .select({ accountDid: follows.accountDid })
      .from(follows)
      .innerJoin(
        registrations,
        eq(follows.accountDid, registrations.accountDid),
      )
      .where(eq(follows.subjectDid, accountDid));
    const addressee = ctx.db
      .select({ accountDid: registrations.accountDid })
      .from(registrations)
      .where(inArray(registrations.accountDid, addresseeDids));

    const [relation] = await ctx.db
      .select({
        isMember: sql<boolean>`${exists(author)}`,
        isFollowedByMember: sql<boolean>`${exists(memberFollow)}`,
        addressesMember: sql<boolean>`${exists(addressee)}`,
      })
      .from(sql`(select 1) as single_row`);
    return required(relation);
  }

  async findMemberDids(ctx: TransactionContext): Promise<Did[]> {
    const rows = await ctx.db
      .select({ did: schema.registrations.accountDid })
      .from(schema.registrations);
    return rows.map((row) => asDid(row.did));
  }

  async findTrackedDids(ctx: TransactionContext): Promise<Did[]> {
    const subjectRegistrations = alias(
      schema.registrations,
      "subject_registrations",
    );
    const rows = await ctx.db
      .selectDistinct({ did: schema.follows.subjectDid })
      .from(schema.follows)
      .innerJoin(
        schema.registrations,
        eq(schema.follows.accountDid, schema.registrations.accountDid),
      )
      .leftJoin(
        subjectRegistrations,
        eq(schema.follows.subjectDid, subjectRegistrations.accountDid),
      )
      .where(isNull(subjectRegistrations.accountDid));
    return rows.map((row) => asDid(row.did));
  }
}
