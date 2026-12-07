import { Redis } from "ioredis";

import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";
import type { Env } from "@/app/server/env";

const TTL_SECONDS = 24 * 60 * 60;

export const memberCacheFactory = ({
  env,
}: {
  env: Pick<Env, "REDIS_URL">;
}): IMemberCache => {
  const redis = new Redis(env.REDIS_URL, { lazyConnect: true });
  const key = (did: string) => `web:member:${did}`;
  return {
    async has(did) {
      return (await redis.exists(key(did))) === 1;
    },
    async add(did) {
      await redis.set(key(did), "1", "EX", TTL_SECONDS);
    },
    async delete(did) {
      await redis.del(key(did));
    },
  };
};
