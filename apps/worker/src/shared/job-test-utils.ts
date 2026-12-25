import { asDid, type Did } from "@atproto/did";
import type { RecordEvent } from "@atproto/tap";
import { asClassArgs } from "@gyaku/di";
import type { databaseFactory } from "@repo/common/infrastructure";
import {
  InMemoryDidCache,
  InMemoryDidResolver,
  InMemoryHandleResolver,
  InMemoryJobQueue,
  InMemoryJobScheduler,
} from "@repo/common-dev";
import { testSetup } from "@repo/test-utils";

import type { UpsertIdentityCommand } from "../application/use-cases/identity/upsert-identity-command.js";
import type { LabelData } from "../domain/label.js";
import { InMemoryLabelFetcher } from "../infrastructure/fetchers/label-fetcher.in-memory.js";
import { InMemoryRepoStatusFetcher } from "../infrastructure/repo-status-fetcher/repo-status-fetcher.in-memory.js";
import { InMemoryTapClient } from "../infrastructure/tap-client/tap-client.in-memory.js";
import { InMemoryWebPushSender } from "../infrastructure/web-push-sender/web-push-sender.in-memory.js";
import { indexCommitCommandFactory as jetstreamCommitCommandFactory } from "../presentation/jetstream.js";
import { indexCommitCommandFactory } from "../presentation/tap.js";
import { InMemoryJobLogger } from "./job-logger.in-memory.js";
import { createWorkerRegistry } from "./registry.js";
import { testEnv } from "./test-utils.js";

// prettier-ignore
const jobTestRegistry = createWorkerRegistry(testEnv)
  .replaceService("tapClient", asClassArgs(InMemoryTapClient))
  .replaceService("repoStatusFetcher", asClassArgs(InMemoryRepoStatusFetcher))
  .replaceService("jobQueue", asClassArgs(InMemoryJobQueue))
  .replaceService("jobScheduler", asClassArgs(InMemoryJobScheduler))
  .replaceService("didCache", asClassArgs(InMemoryDidCache))
  .replaceService("didResolver", asClassArgs(InMemoryDidResolver))
  .replaceService("handleResolver", asClassArgs(InMemoryHandleResolver))
  .replaceService("labelFetcher", asClassArgs(InMemoryLabelFetcher))
  .replaceService("webPushSender", asClassArgs(InMemoryWebPushSender))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  .replaceValue("syncWorker", {} as never);

export const setupJobTest = async (
  db: ReturnType<typeof databaseFactory> = testSetup.ctx.db,
) => {
  const services = await jobTestRegistry.replaceValue("db", db).resolve();
  const indexCommit = async (event: RecordEvent) => {
    await services.indexCommitUseCase.execute(indexCommitCommandFactory(event));
  };
  const indexJetstreamCommit = async (
    event: Parameters<typeof jetstreamCommitCommandFactory>[0],
  ) => {
    await services.indexCommitUseCase.execute(
      jetstreamCommitCommandFactory(event),
    );
  };
  const fetchRecord = (job: { uri: string; depth: number; live: boolean }) =>
    services.fetchRecordUseCase.execute({
      ...job,
      jobLogger: new InMemoryJobLogger(),
    });
  const runSyncAccountKindJobs = async () => {
    const jobs = [...services.jobScheduler.getSyncAccountKindJobs()];
    services.jobScheduler.clear();
    for (const job of jobs) {
      await services.syncAccountKindUseCase.execute(job);
    }
  };
  const runCheckBackfillJobs = async () => {
    const jobs = [...services.jobScheduler.getCheckBackfillJobs()];
    services.jobScheduler.clear();
    for (const job of jobs) {
      await services.checkBackfillUseCase.execute(job);
    }
  };
  const sendPushNotification = (recordUri: string, recipientDid: string) =>
    services.sendPushNotificationUseCase.execute({
      recordUri,
      recipientDid: asDid(recipientDid),
      attempt: 0,
      jobLogger: new InMemoryJobLogger(),
    });
  const runSendPushNotificationJobs = async () => {
    const jobs = [...services.jobScheduler.getSendPushNotificationJobs()];
    services.jobScheduler.clear();
    for (const { recordUri, ...job } of jobs) {
      await services.sendPushNotificationUseCase.execute({
        ...job,
        recordUri: recordUri.toString(),
        jobLogger: new InMemoryJobLogger(),
      });
    }
  };
  const aggregatePostStats = async (uris: string[]) => {
    await services.jobQueue.addBatchItems({
      queueName: "aggregatePostStats",
      items: uris,
    });
    await services.aggregatePostStatsUseCase.execute();
  };
  return {
    indexCommit,
    indexJetstreamCommit,
    fetchRecord,
    aggregatePostStats,
    sendPushNotification,
    runSendPushNotificationJobs,
    webPushSender: services.webPushSender,
    runSyncAccountKindJobs,
    runCheckBackfillJobs,
    recountMemberStats: () => services.recountMemberStatsUseCase.execute(),
    scheduleBackfillChecks: () =>
      services.scheduleBackfillChecksUseCase.execute(),
    jobScheduler: services.jobScheduler,
    syncAccountKind: (did: Did) =>
      services.syncAccountKindUseCase.execute({ did }),
    checkBackfill: (did: Did, attempt = 0) =>
      services.checkBackfillUseCase.execute({ did, attempt }),
    resolveDid: (did: Did) => services.resolveDidUseCase.execute(did),
    upsertIdentity: (command: UpsertIdentityCommand) =>
      services.upsertIdentityUseCase.execute(command),
    didResolver: services.didResolver,
    handleResolver: services.handleResolver,
    indexLabel: (label: LabelData) => services.indexLabelUseCase.execute(label),
    tapClient: services.tapClient,
    repoStatusFetcher: services.repoStatusFetcher,
    labelFetcher: services.labelFetcher,
  };
};
