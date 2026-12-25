import {
  connectionPoolFactory,
  databaseFactory,
  LoggerManager,
} from "@repo/common/infrastructure";
import { schema } from "@repo/db";
import { reset } from "drizzle-seed";
import { inject, test as base } from "vitest";

import { createSeed } from "./seed/index.js";

export const test = base
  .extend("databaseUrl", { scope: "worker" }, () => {
    const databaseUrl: string | undefined = inject("databaseUrl");
    if (!databaseUrl) {
      throw new Error(
        "databaseUrlがありません。globalSetupに@repo/common-dev/global-setupを指定してください",
      );
    }
    return databaseUrl;
  })
  .extend("pool", { scope: "worker" }, ({ databaseUrl }, { onCleanup }) => {
    const pool = connectionPoolFactory({ env: { DATABASE_URL: databaseUrl } });
    onCleanup(() => pool.end());
    return pool;
  })
  .extend("db", async ({ pool }) => {
    const db = databaseFactory(pool, new LoggerManager({ LOG_LEVEL: "error" }));
    await reset(db, schema);
    return db;
  })
  .extend("seed", ({ db }) => createSeed(db));
