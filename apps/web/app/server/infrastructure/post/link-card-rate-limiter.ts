import { Redis } from "ioredis";

import type { ILinkCardRateLimiter } from "@/app/server/application/interfaces/link-card-rate-limiter";
import type { Env } from "@/app/server/env";

const LIMIT_PER_MINUTE = 30;

export const linkCardRateLimiterFactory = ({
  env,
}: {
  env: Pick<Env, "REDIS_URL">;
}): ILinkCardRateLimiter => {
  const redis = new Redis(env.REDIS_URL, { lazyConnect: true });
  return {
    async consume(did) {
      const key = `web:link-card-rate:${did}`;
      const results = await redis
        .multi()
        .set(key, 0, "EX", 60, "NX")
        .incr(key)
        .exec();
      return Number(results?.[1]?.[1]) <= LIMIT_PER_MINUTE;
    },
  };
};
