import { asDid } from "@atproto/did";
import type { TransactionContext } from "@repo/common/interface";
import { schema } from "@repo/db";

import type { INotificationRepository } from "../../../application/interfaces/repositories/notification-repository.js";
import type { Notification } from "../../../domain/notification.js";
import { sanitizeDate } from "../../utils/data-sanitizer.js";

export class NotificationRepository implements INotificationRepository {
  async save({
    ctx,
    notifications,
  }: {
    ctx: TransactionContext;
    notifications: Notification[];
  }) {
    if (notifications.length === 0) return [];
    const rows = await ctx.db
      .insert(schema.notifications)
      .values(
        notifications.map((n) => ({ ...n, sortAt: sanitizeDate(n.sortAt) })),
      )
      .onConflictDoNothing()
      .returning({
        recordUri: schema.notifications.recordUri,
        recipientDid: schema.notifications.recipientDid,
      });
    return rows.map((row) => ({
      ...row,
      recipientDid: asDid(row.recipientDid),
    }));
  }
}
