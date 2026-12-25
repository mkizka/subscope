import type { Did } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";

import type { MemberRelation } from "../member-relation.js";

export interface IRegistrationQuery {
  isMember: (ctx: TransactionContext, accountDid: string) => Promise<boolean>;
  findMemberRelation: (
    ctx: TransactionContext,
    params: { accountDid: Did; addresseeDids: Did[] },
  ) => Promise<MemberRelation>;
  findMemberDids: (ctx: TransactionContext) => Promise<Did[]>;
  findTrackedDids: (ctx: TransactionContext) => Promise<Did[]>;
}
