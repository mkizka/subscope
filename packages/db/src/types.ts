import type { InferInsertModel, InferSelectModel } from "drizzle-orm";

import type * as schema from "./schema.js";

export type AccountInsert = Omit<
  InferInsertModel<typeof schema.accounts>,
  "did" | "indexedAt"
>;

export type AccountStatus = InferSelectModel<typeof schema.accounts>["status"];

export type BackfillStatus = NonNullable<
  InferSelectModel<typeof schema.accounts>["backfillStatus"]
>;

export type PostInsert = Omit<
  InferInsertModel<typeof schema.posts>,
  "uri" | "indexedAt" | "sortAt"
>;

export type RecordInsert = Omit<
  InferInsertModel<typeof schema.records>,
  "uri" | "indexedAt"
>;
