import type { Did } from "@atproto/did";
import { asDid } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";

import type { IRegistrationQuery } from "../../../application/interfaces/queries/registration-query.js";

export class InMemoryRegistrationQuery implements IRegistrationQuery {
  private registrations: Set<string> = new Set();
  private followed: Set<string> = new Set();

  add(accountDid: string): void {
    this.registrations.add(accountDid);
  }

  addFollowed(subjectDid: string): void {
    this.followed.add(subjectDid);
  }

  clear(): void {
    this.registrations.clear();
    this.followed.clear();
  }

  async filterMembers(_ctx: TransactionContext, dids: string[]) {
    return dids.filter((did) => this.registrations.has(did)).map(asDid);
  }

  async findMemberRelation(
    _ctx: TransactionContext,
    { accountDid, addresseeDids }: { accountDid: Did; addresseeDids: Did[] },
  ) {
    return {
      isMember: this.registrations.has(accountDid),
      isFollowedByMember: this.followed.has(accountDid),
      addressesMember: addresseeDids.some((did) => this.registrations.has(did)),
    };
  }

  async findMemberDids(_ctx: TransactionContext): Promise<Did[]> {
    return [...this.registrations].map((did) => asDid(did));
  }

  async findTrackedDids(_ctx: TransactionContext): Promise<Did[]> {
    return [...this.followed]
      .filter((did) => !this.registrations.has(did))
      .map((did) => asDid(did));
  }
}
