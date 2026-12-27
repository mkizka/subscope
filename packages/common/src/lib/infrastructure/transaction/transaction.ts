import {
  type AfterCommitContext,
  type DatabaseClient,
  type ITransactionManager,
  UnstorableValueError,
} from "@repo/common/interface";
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";

const DATA_EXCEPTION_OR_LIMIT_EXCEEDED = /^(22|54)/;

const toTransactionError = (error: unknown) => {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return cause instanceof DatabaseError &&
    DATA_EXCEPTION_OR_LIMIT_EXCEEDED.test(cause.code ?? "")
    ? new UnstorableValueError(cause.message, { cause: error })
    : error;
};

export class TransactionManager implements ITransactionManager {
  constructor(private readonly db: DatabaseClient) {}

  async transaction<T>(
    fn: (ctx: AfterCommitContext) => Promise<T>,
  ): Promise<T> {
    const tasks: (() => Promise<void>)[] = [];
    const result = await this.db
      .transaction((tx) =>
        fn({ db: tx, afterCommit: (task) => tasks.push(task) }),
      )
      .catch((error: unknown) => {
        throw toTransactionError(error);
      });
    for (const task of tasks) await task();
    return result;
  }
}
