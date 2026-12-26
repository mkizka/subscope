import type { IJobQueue, QueueName } from "@repo/common/interface";

export class InMemoryJobQueue implements IJobQueue {
  private readonly batchItems = new Map<QueueName, Set<string>>();

  getQueues() {
    return [];
  }

  async add(): Promise<void> {}

  async addBatchItems({
    queueName,
    items,
  }: {
    queueName: QueueName;
    items: string[];
  }): Promise<void> {
    const batch = this.batchItems.get(queueName) ?? new Set();
    items.forEach((item) => batch.add(item));
    this.batchItems.set(queueName, batch);
  }

  async popBatchItems(queueName: QueueName, count: number): Promise<string[]> {
    const batch = this.batchItems.get(queueName) ?? new Set();
    const items = [...batch].slice(0, count);
    items.forEach((item) => batch.delete(item));
    return items;
  }

  async upsertCronJob(): Promise<void> {}
}
