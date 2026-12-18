import type { Did } from "@atproto/did";
import type { DatabaseClient } from "@repo/common/interface";
import { schema } from "@repo/db";
import {
  and,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  like,
  lt,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import type {
  NotificationDto,
  NotificationReason,
} from "../../../application/dto/notification-dto.js";
import type { INotificationQuery } from "../../../application/interfaces/queries/notification-query.js";

export class NotificationQuery implements INotificationQuery {
  constructor(private readonly db: DatabaseClient) {}

  async findNotifications(params: {
    recipientDid: Did;
    limit: number;
    cursor?: Date;
    reasons?: NotificationReason[];
  }): Promise<NotificationDto[]> {
    const { notifications, posts, records, registrations } = schema;
    const gates = alias(records, "gates");
    const rows = await this.db
      .select({
        recordUri: notifications.recordUri,
        cid: records.cid,
        record: records.json,
        authorDid: notifications.authorDid,
        reason: notifications.reason,
        reasonSubject: notifications.reasonSubject,
        sortAt: notifications.sortAt,
        seenAt: registrations.seenAt,
      })
      .from(notifications)
      .innerJoin(records, eq(records.uri, notifications.recordUri))
      .leftJoin(
        registrations,
        eq(registrations.accountDid, notifications.recipientDid),
      )
      .where(
        and(
          eq(notifications.recipientDid, params.recipientDid),
          params.cursor ? lt(notifications.sortAt, params.cursor) : undefined,
          params.reasons
            ? inArray(notifications.reason, params.reasons)
            : undefined,
          notExists(
            this.db
              .select({ uri: posts.uri })
              .from(posts)
              .innerJoin(
                gates,
                eq(
                  gates.uri,
                  sql`replace(${posts.replyRootUri}, '/app.bsky.feed.post/', '/app.bsky.feed.threadgate/')`,
                ),
              )
              .where(
                and(
                  eq(notifications.reason, "reply"),
                  eq(posts.uri, notifications.recordUri),
                  like(posts.replyRootUri, `at://${params.recipientDid}/%`),
                  sql`${gates.json}->'hiddenReplies' ? ${notifications.recordUri}`,
                ),
              ),
          ),
        ),
      )
      .orderBy(desc(notifications.sortAt))
      .limit(params.limit);

    return rows.map(({ seenAt, ...row }) => ({
      ...row,
      isRead: seenAt !== null && row.sortAt <= seenAt,
    }));
  }

  async countUnread(recipientDid: Did, seenAt?: Date): Promise<number> {
    const { notifications, registrations } = schema;
    const [row] = await this.db
      .select({ count: count() })
      .from(notifications)
      .leftJoin(
        registrations,
        eq(registrations.accountDid, notifications.recipientDid),
      )
      .where(
        and(
          eq(notifications.recipientDid, recipientDid),
          seenAt
            ? gt(notifications.sortAt, seenAt)
            : or(
                isNull(registrations.seenAt),
                gt(notifications.sortAt, registrations.seenAt),
              ),
        ),
      );
    return row?.count ?? 0;
  }
}
