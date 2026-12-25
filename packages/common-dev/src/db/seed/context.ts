import type { DatabaseClient } from "@repo/common/interface";

import type { Actor } from "./account.js";

export type SeedContext = { db: DatabaseClient; nextDate: () => Date };

export type ActorContext = SeedContext & { actor: Actor };

export const createSeedContext = (db: DatabaseClient): SeedContext => {
  let current = Date.now() - 24 * 60 * 60 * 1000;
  return {
    db,
    nextDate: () => {
      current += 1000;
      return new Date(current);
    },
  };
};
