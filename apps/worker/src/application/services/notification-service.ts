import { asDid } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import type { AfterCommitContext, IJobScheduler } from "@repo/common/interface";

import type { IRegistrationQuery } from "../../domain/interfaces/registration-query.js";
import type { Notification } from "../../domain/notification.js";
import type { Origin } from "../../domain/origin.js";
import type { NotificationPolicy } from "../../domain/services/notification-policy.js";
import type { INotificationRepository } from "../interfaces/repositories/notification-repository.js";

export class NotificationService {
  constructor(
    private readonly deps: {
      notificationRepository: INotificationRepository;
      registrationQuery: IRegistrationQuery;
      notificationPolicy: NotificationPolicy;
      jobScheduler: IJobScheduler;
    },
  ) {}

  async notify({
    ctx,
    origin,
    notifications,
  }: {
    ctx: AfterCommitContext;
    origin: Origin;
    notifications: () => Notification[] | Promise<Notification[]>;
  }) {
    if (!origin.notifies) {
      return;
    }
    const candidates = await notifications();
    const memberDids = await this.deps.registrationQuery.filterMembers(
      ctx,
      candidates.map(({ recipientDid }) => recipientDid),
    );
    const deliverable = this.deps.notificationPolicy.selectDeliverable({
      receivedAt: origin.receivedAt,
      candidates,
      memberDids,
    });
    const created = await this.deps.notificationRepository.save({
      ctx,
      notifications: deliverable,
    });
    for (const { recordUri, recipientDid } of created) {
      ctx.afterCommit(() =>
        this.deps.jobScheduler.scheduleSendPushNotification(
          new AtUri(recordUri),
          { recipientDid: asDid(recipientDid), attempt: 0 },
        ),
      );
    }
  }
}
