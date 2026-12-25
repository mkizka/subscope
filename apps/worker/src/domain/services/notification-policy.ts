import type { Notification } from "../notification.js";

const STALE_THRESHOLD_MS = 2 * 24 * 60 * 60 * 1000;

export const notificationPolicy = {
  selectDeliverable({
    receivedAt,
    candidates,
    memberDids,
  }: {
    receivedAt: Date;
    candidates: Notification[];
    memberDids: string[];
  }) {
    const staleBefore = receivedAt.getTime() - STALE_THRESHOLD_MS;
    const byRecipient = new Map<string, Notification>();
    for (const candidate of candidates) {
      const { recipientDid, authorDid, sortAt } = candidate;
      if (
        recipientDid !== authorDid &&
        !byRecipient.has(recipientDid) &&
        sortAt.getTime() >= staleBefore &&
        memberDids.includes(recipientDid)
      ) {
        byRecipient.set(recipientDid, candidate);
      }
    }
    return [...byRecipient.values()];
  },
};
