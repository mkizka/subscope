import type { AtUri } from "@atproto/syntax";
import type { TransactionContext } from "@repo/common/interface";

import type { IRecordRepository } from "../../../application/interfaces/repositories/record-repository.js";
import type { Record } from "../../../domain/record.js";

export class InMemoryRecordRepository implements IRecordRepository {
  private records: Map<string, Record> = new Map();

  add(record: Record): void {
    this.records.set(record.uri.toString(), record);
  }

  clear(): void {
    this.records.clear();
  }

  findAll(): Record[] {
    return Array.from(this.records.values());
  }

  async find({
    uri,
  }: {
    ctx: TransactionContext;
    uri: AtUri;
  }): Promise<Record | null> {
    return this.records.get(uri.toString()) ?? null;
  }

  async save({
    record,
  }: {
    ctx: TransactionContext;
    record: Record;
  }): Promise<void> {
    this.records.set(record.uri.toString(), record);
  }

  async delete({
    uri,
  }: {
    ctx: TransactionContext;
    uri: AtUri;
  }): Promise<boolean> {
    return this.records.delete(uri.toString());
  }
}
