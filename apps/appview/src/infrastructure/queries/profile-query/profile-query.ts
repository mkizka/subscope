import { asDid, type Did } from "@atproto/did";
import { isValidHandle } from "@atproto/syntax";
import type { DatabaseClient } from "@repo/common/interface";
import { schema } from "@repo/db";
import { desc, eq, ilike, inArray } from "drizzle-orm";
import { union } from "drizzle-orm/pg-core";

import type { ProfileDto } from "../../../application/dto/profile-dto.js";
import type { IProfileQuery } from "../../../application/interfaces/queries/profile-query.js";

const toDto = ({
  account,
  profile,
}: {
  account: typeof schema.accounts.$inferSelect;
  profile: typeof schema.profiles.$inferSelect | null;
}): ProfileDto => ({
  accountDid: asDid(account.did),
  handle: isValidHandle(account.handle) ? account.handle : null,
  displayName: profile?.displayName ?? null,
  description: profile?.description ?? null,
  avatarCid: profile?.avatarCid ?? null,
  bannerCid: profile?.bannerCid ?? null,
  createdAt: profile?.createdAt ?? null,
  indexedAt: profile?.indexedAt ?? account.indexedAt,
  status: account.status,
});

const escapeLike = (query: string) => query.replace(/[%_]/g, "\\$&");

export class ProfileQuery implements IProfileQuery {
  constructor(private readonly db: DatabaseClient) {}

  async findByDids(dids: Did[]): Promise<ProfileDto[]> {
    const rows = await this.db
      .select({ account: schema.accounts, profile: schema.profiles })
      .from(schema.accounts)
      .leftJoin(
        schema.profiles,
        eq(schema.accounts.did, schema.profiles.accountDid),
      )
      .where(inArray(schema.accounts.did, dids));
    return rows.map(toDto);
  }

  async search(params: {
    query: string;
    limit: number;
    offset?: number;
  }): Promise<ProfileDto[]> {
    const offset = params.offset ?? 0;
    const pattern = `%${escapeLike(params.query)}%`;
    const byHandle = this.db
      .select({ did: schema.accounts.did })
      .from(schema.accounts)
      .where(ilike(schema.accounts.handle, pattern))
      .orderBy(desc(schema.accounts.indexedAt), schema.accounts.did)
      .limit(offset + params.limit);
    const displayNameMatches = this.db
      .select({ accountDid: schema.profiles.accountDid })
      .from(schema.profiles)
      .where(ilike(schema.profiles.displayName, pattern));
    const matchedProfiles = (
      params.query.length >= 3
        ? displayNameMatches.limit(Number.MAX_SAFE_INTEGER)
        : displayNameMatches
    ).as("matched_profiles");
    const byDisplayName = this.db
      .select({ did: schema.accounts.did })
      .from(matchedProfiles)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.did, matchedProfiles.accountDid),
      )
      .orderBy(desc(schema.accounts.indexedAt), schema.accounts.did)
      .limit(offset + params.limit);
    const rows = await this.db
      .select({ account: schema.accounts, profile: schema.profiles })
      .from(schema.accounts)
      .leftJoin(
        schema.profiles,
        eq(schema.accounts.did, schema.profiles.accountDid),
      )
      .where(inArray(schema.accounts.did, union(byHandle, byDisplayName)))
      .orderBy(desc(schema.accounts.indexedAt), schema.accounts.did)
      .limit(params.limit)
      .offset(offset);
    return rows.map(toDto);
  }

  async searchUnordered(params: {
    query: string;
    limit: number;
    prefix: boolean;
  }): Promise<ProfileDto[]> {
    const escaped = escapeLike(params.query);
    const pattern = params.prefix ? `${escaped}%` : `%${escaped}%`;
    const byHandle = this.db
      .select({ did: schema.accounts.did })
      .from(schema.accounts)
      .where(ilike(schema.accounts.handle, pattern))
      .limit(params.limit);
    const byDisplayName = this.db
      .select({ did: schema.profiles.accountDid })
      .from(schema.profiles)
      .where(ilike(schema.profiles.displayName, pattern))
      .limit(params.limit);
    const rows = await this.db
      .select({ account: schema.accounts, profile: schema.profiles })
      .from(schema.accounts)
      .leftJoin(
        schema.profiles,
        eq(schema.accounts.did, schema.profiles.accountDid),
      )
      .where(inArray(schema.accounts.did, union(byHandle, byDisplayName)))
      .limit(params.limit);
    return rows.map(toDto);
  }
}
