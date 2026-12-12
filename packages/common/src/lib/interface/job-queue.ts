import type { Did } from "@atproto/did";
import type { Queue } from "bullmq";

type FetchRecordData = {
  uri: string;
  depth: number;
  live: boolean;
};

type AggregateAccountStatsData = {
  did: Did;
};

type CheckBackfillData = {
  did: Did;
  attempt: number;
};

type SyncAccountKindData = {
  did: Did;
};

type SendPushNotificationData = {
  recordUri: string;
  recipientDid: Did;
  attempt: number;
};

export type JobData = {
  resolveDid: Did;
  fetchRecord: FetchRecordData;
  aggregatePostStats: null;
  aggregateAccountStats: AggregateAccountStatsData;
  syncAccountKind: SyncAccountKindData;
  checkBackfill: CheckBackfillData;
  sendPushNotification: SendPushNotificationData;
  recountMemberStats: null;
};

export type QueueName = keyof JobData;

export type JobOptions = {
  jobId?: string;
  deduplication?: { id: string; keepLastIfActive: boolean };
  delay?: number;
  priority?: number;
};

export interface IJobQueue {
  getQueues: () => Queue[];
  add: <T extends QueueName>(params: {
    queueName: T;
    jobName: string;
    data: JobData[T];
    options?: JobOptions;
  }) => Promise<void>;
  addBatchItems: (params: {
    queueName: QueueName;
    items: string[];
    options?: JobOptions;
  }) => Promise<void>;
  popBatchItems: (queueName: QueueName, count: number) => Promise<string[]>;
  upsertCronJob: (params: {
    queueName: QueueName;
    pattern: string;
  }) => Promise<void>;
}
