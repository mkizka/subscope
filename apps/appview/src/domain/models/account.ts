import { asDid, type Did } from "@atproto/did";
import type { Handle } from "@repo/common/domain";
import { asHandle } from "@repo/common/domain";

export type BackfillStatus = "inProgress" | "completed" | "error";

export type AccountParams = {
  did: string;
  handle: string | null;
  isAdmin: boolean;
  backfillStatus?: BackfillStatus | null;
  indexedAt: Date;
};

export class Account {
  readonly did: Did;
  readonly handle: Handle | null;
  private _isAdmin: boolean;
  readonly backfillStatus: BackfillStatus | null;
  readonly indexedAt: Date;

  private constructor(params: AccountParams) {
    this.did = asDid(params.did);
    this.handle = params.handle ? asHandle(params.handle) : null;
    this._isAdmin = params.isAdmin;
    this.backfillStatus = params.backfillStatus ?? null;
    this.indexedAt = params.indexedAt;
  }

  static create(params: { did: string; handle?: string | null }): Account {
    return new Account({
      did: params.did,
      handle: params.handle ?? null,
      isAdmin: false,
      indexedAt: new Date(),
    });
  }

  static reconstruct(params: AccountParams): Account {
    return new Account(params);
  }

  get isAdmin(): boolean {
    return this._isAdmin;
  }

  promoteToAdmin(): void {
    this._isAdmin = true;
  }

  demoteFromAdmin(): void {
    this._isAdmin = false;
  }
}
