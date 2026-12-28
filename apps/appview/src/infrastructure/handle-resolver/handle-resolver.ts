import type { Did } from "@atproto/did";
import { asDid } from "@atproto/did";
import { asHandle, type Handle } from "@repo/common/domain";
import type { DatabaseClient } from "@repo/common/interface";
import { schema } from "@repo/db";
import { eq, inArray } from "drizzle-orm";

import {
  HandleResolutionError,
  type IHandleResolver,
} from "../../application/interfaces/handle-resolver.js";

export class HandleResolver implements IHandleResolver {
  constructor(private readonly db: DatabaseClient) {}

  async resolve(handle: Handle): Promise<Did> {
    const [account] = await this.db
      .select({
        did: schema.accounts.did,
      })
      .from(schema.accounts)
      .where(eq(schema.accounts.handle, asHandle(handle)))
      .limit(1);
    if (!account) {
      throw new HandleResolutionError(handle);
    }
    return asDid(account.did);
  }

  async resolveMany(handles: Handle[]) {
    const accounts = await this.db
      .select({
        did: schema.accounts.did,
        handle: schema.accounts.handle,
      })
      .from(schema.accounts)
      .where(inArray(schema.accounts.handle, handles.map(asHandle)));
    const didByHandle = new Map(
      accounts.map((account) => [account.handle, asDid(account.did)]),
    );
    return handles.reduce<Record<Handle, Did>>((acc, handle) => {
      const did = didByHandle.get(asHandle(handle));
      if (did) acc[handle] = did;
      return acc;
    }, {});
  }
}
