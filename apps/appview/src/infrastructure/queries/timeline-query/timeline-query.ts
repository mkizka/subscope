import { asDid, type Did } from "@atproto/did";
import { asAtUriString } from "@atproto/syntax";
import type { DatabaseClient } from "@repo/common/interface";
import { schema } from "@repo/db";
import { and, desc, eq, exists, isNull, lt, or, sql } from "drizzle-orm";

import type { FeedItemDto } from "../../../application/dto/feed-item-dto.js";
import type { ITimelineQuery } from "../../../application/interfaces/queries/timeline-query.js";

export class TimelineQuery implements ITimelineQuery {
  constructor(private readonly db: DatabaseClient) {}

  async findFeedItems({
    viewerDid,
    cursor,
    limit,
  }: {
    viewerDid: Did;
    cursor?: Date;
    limit: number;
  }): Promise<FeedItemDto[]> {
    const authors = this.db
      .select({ did: sql<string>`${schema.follows.subjectDid}`.as("did") })
      .from(schema.follows)
      .where(eq(schema.follows.accountDid, viewerDid))
      .unionAll(
        this.db
          .select({ did: sql<string>`${schema.accounts.did}`.as("did") })
          .from(schema.accounts)
          .where(eq(schema.accounts.did, viewerDid)),
      )
      .as("authors");

    const latestOfAuthor = this.db
      .select({
        accountDid: schema.feedItems.accountDid,
        sortAt: schema.feedItems.sortAt,
      })
      .from(schema.feedItems)
      .where(
        and(
          eq(schema.feedItems.accountDid, authors.did),
          cursor ? lt(schema.feedItems.sortAt, cursor) : undefined,
        ),
      )
      .orderBy(desc(schema.feedItems.sortAt))
      .limit(limit)
      .as("latest_of_author");

    const latest = this.db
      .select({
        accountDid: latestOfAuthor.accountDid,
        sortAt: latestOfAuthor.sortAt,
      })
      .from(authors)
      .crossJoinLateral(latestOfAuthor)
      .orderBy(desc(latestOfAuthor.sortAt))
      .limit(limit)
      .as("latest");

    const feedItems = await this.db
      .select({
        uri: schema.feedItems.uri,
        sortAt: schema.feedItems.sortAt,
        type: schema.feedItems.type,
        accountDid: schema.feedItems.accountDid,
        subjectUri: schema.feedItems.subjectUri,
      })
      .from(schema.feedItems)
      .innerJoin(
        latest,
        and(
          eq(schema.feedItems.accountDid, latest.accountDid),
          eq(schema.feedItems.sortAt, latest.sortAt),
        ),
      )
      .orderBy(desc(schema.feedItems.sortAt))
      .limit(limit);

    return feedItems.map(toFeedItemDto);
  }

  async findLocalFeedItems({
    cursor,
    limit,
    adminOnly,
  }: {
    cursor?: Date;
    limit: number;
    adminOnly: boolean;
  }): Promise<FeedItemDto[]> {
    const members = this.db
      .select({
        did: sql<string>`${schema.registrations.accountDid}`.as("did"),
      })
      .from(schema.registrations)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.did, schema.registrations.accountDid),
      )
      .where(adminOnly ? eq(schema.accounts.isAdmin, true) : undefined)
      .as("members");

    const latestOfMember = this.db
      .select({
        uri: schema.feedItems.uri,
        sortAt: schema.feedItems.sortAt,
        type: schema.feedItems.type,
        accountDid: schema.feedItems.accountDid,
        subjectUri: schema.feedItems.subjectUri,
      })
      .from(schema.feedItems)
      .leftJoin(schema.posts, eq(schema.feedItems.uri, schema.posts.uri))
      .where(
        and(
          eq(schema.feedItems.accountDid, members.did),
          cursor ? lt(schema.feedItems.sortAt, cursor) : undefined,
          or(
            eq(schema.feedItems.type, "repost"),
            isNull(schema.posts.replyParentUri),
          ),
        ),
      )
      .orderBy(desc(schema.feedItems.sortAt))
      .limit(limit)
      .as("latest_of_member");

    const feedItems = await this.db
      .select({
        uri: latestOfMember.uri,
        sortAt: latestOfMember.sortAt,
        type: latestOfMember.type,
        accountDid: latestOfMember.accountDid,
        subjectUri: latestOfMember.subjectUri,
      })
      .from(members)
      .crossJoinLateral(latestOfMember)
      .orderBy(desc(latestOfMember.sortAt))
      .limit(limit);

    return feedItems.map(toFeedItemDto);
  }

  async findListFeedItems({
    listUri,
    cursor,
    limit,
  }: {
    listUri: string;
    cursor?: Date;
    limit: number;
  }): Promise<FeedItemDto[]> {
    const filters = [];
    if (cursor) {
      filters.push(lt(schema.feedItems.sortAt, cursor));
    }

    const feedItems = await this.db
      .select()
      .from(schema.feedItems)
      .where(
        and(
          ...filters,
          exists(
            this.db
              .select()
              .from(schema.listItems)
              .where(
                and(
                  eq(schema.listItems.listUri, listUri),
                  eq(schema.listItems.subjectDid, schema.feedItems.accountDid),
                ),
              ),
          ),
        ),
      )
      .orderBy(desc(schema.feedItems.sortAt))
      .limit(limit);

    return feedItems.map(toFeedItemDto);
  }
}

const toFeedItemDto = (item: {
  uri: string;
  type: FeedItemDto["type"];
  subjectUri: string | null;
  accountDid: string;
  sortAt: Date;
}): FeedItemDto => ({
  uri: asAtUriString(item.uri),
  type: item.type,
  subjectUri: item.subjectUri ? asAtUriString(item.subjectUri) : null,
  accountDid: asDid(item.accountDid),
  sortAt: item.sortAt,
});
