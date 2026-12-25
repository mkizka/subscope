import type { Did } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";

import type { MemberRelation } from "../../../domain/member-relation.js";

export interface IRegistrationQuery {
  filterMembers: (ctx: TransactionContext, dids: string[]) => Promise<Did[]>;
  findMemberRelation: (
    ctx: TransactionContext,
    params: { accountDid: Did; addresseeDids: Did[] },
  ) => Promise<MemberRelation>;
  findMemberDids: (ctx: TransactionContext) => Promise<Did[]>;
  findTrackedDids: (ctx: TransactionContext) => Promise<Did[]>;
}
