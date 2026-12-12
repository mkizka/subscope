import type { Did } from "@atproto/did";
import type { AtUri } from "@atproto/syntax";

import type { IJobQueue } from "../../interface/job-queue.js";
import type { IJobScheduler } from "../../interface/job-scheduler.js";

const AGGREGATE_STATS_DELAY_MS = 10 * 1000;

const RECOUNT_MEMBER_STATS_CRON = "0 19 * * *";

const SEND_PUSH_NOTIFICATION_RETRY_DELAY_MS = 5 * 1000;

const CHECK_BACKFILL_DELAYS_MS = [
  0,
  10 * 1000,
  60 * 1000,
  5 * 60 * 1000,
  10 * 60 * 1000,
];

export class JobScheduler implements IJobScheduler {
  constructor(private readonly jobQueue: IJobQueue) {}

  async scheduleFetchRecord(
    uri: AtUri,
    { live, depth }: { live: boolean; depth: number },
  ): Promise<void> {
    const uriString = uri.toString();
    await this.jobQueue.add({
      queueName: "fetchRecord",
      jobName: uriString,
      data: {
        uri: uriString,
        depth,
        live,
      },
      options: {
        jobId: uriString,
        priority: live ? undefined : 1,
      },
    });
  }

  async scheduleResolveDid(
    did: Did,
    { live }: { live: boolean },
  ): Promise<void> {
    const jobName = `at://${did}`;
    await this.jobQueue.add({
      queueName: "resolveDid",
      jobName,
      data: did,
      options: {
        jobId: jobName,
        priority: live ? undefined : 1,
      },
    });
  }

  async scheduleSyncAccountKind(
    did: Did,
    { fromRegistration }: { fromRegistration: boolean },
  ): Promise<void> {
    await this.jobQueue.add({
      queueName: "syncAccountKind",
      jobName: did,
      data: { did },
      options: {
        priority: fromRegistration ? undefined : 1,
      },
    });
  }

  async scheduleCheckBackfill(did: Did, attempt: number): Promise<void> {
    await this.jobQueue.add({
      queueName: "checkBackfill",
      jobName: did,
      data: { did, attempt },
      options: {
        deduplication: { id: did, keepLastIfActive: true },
        delay:
          CHECK_BACKFILL_DELAYS_MS[attempt] ?? CHECK_BACKFILL_DELAYS_MS.at(-1),
      },
    });
  }

  async scheduleSendPushNotification(
    recordUri: AtUri,
    { recipientDid, attempt }: { recipientDid: Did; attempt: number },
  ): Promise<void> {
    const uriString = recordUri.toString();
    await this.jobQueue.add({
      queueName: "sendPushNotification",
      jobName: `${uriString}:${recipientDid}`,
      data: { recordUri: uriString, recipientDid, attempt },
      options: {
        delay:
          attempt === 0 ? undefined : SEND_PUSH_NOTIFICATION_RETRY_DELAY_MS,
      },
    });
  }

  async scheduleAggregatePostStats(uri: AtUri): Promise<void> {
    await this.jobQueue.addBatchItems({
      queueName: "aggregatePostStats",
      items: [uri.toString()],
      options: { delay: AGGREGATE_STATS_DELAY_MS },
    });
  }

  async scheduleAggregateAccountStats(did: Did): Promise<void> {
    await this.jobQueue.add({
      queueName: "aggregateAccountStats",
      jobName: did,
      data: { did },
      options: {
        deduplication: { id: did, keepLastIfActive: true },
        delay: AGGREGATE_STATS_DELAY_MS,
      },
    });
  }

  async scheduleDailyRecountMemberStats(): Promise<void> {
    await this.jobQueue.upsertCronJob({
      queueName: "recountMemberStats",
      pattern: RECOUNT_MEMBER_STATS_CRON,
    });
  }
}
