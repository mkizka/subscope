import type { Did } from "@atproto/did";
import type { CacheResult, DidDocument } from "@atproto/identity";
import type { IDidCache, IMetricReporter } from "@repo/common/interface";
import { Redis } from "ioredis";

type CacheVal = {
  doc: DidDocument;
  updatedAt: number;
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const cacheKey = (did: Did) => `did-cache:${did}`;

export class RedisDidCache implements IDidCache {
  private readonly redis: Redis;
  private readonly maxTTL = DAY;
  private readonly staleTTL = HOUR;

  constructor(
    env: { REDIS_URL: string },
    private readonly metricReporter: IMetricReporter,
  ) {
    this.redis = new Redis(env.REDIS_URL, { lazyConnect: true });
  }

  async cacheDid(did: Did, doc: DidDocument): Promise<void> {
    const val: CacheVal = { doc, updatedAt: Date.now() };
    await this.redis.set(cacheKey(did), JSON.stringify(val), "PX", this.maxTTL);
  }

  async checkCache(did: Did): Promise<CacheResult | null> {
    const json = await this.redis.get(cacheKey(did));
    if (!json) {
      this.metricReporter.increment("resolve_did_cache_miss_total");
      return null;
    }
    this.metricReporter.increment("resolve_did_cache_hit_total");

    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const val = JSON.parse(json) as CacheVal;
    const stale = Date.now() > val.updatedAt + this.staleTTL;

    return {
      ...val,
      did,
      stale,
      // TTLが切れたらRedisが自動的に削除するため使わない
      expired: false,
    };
  }

  async refreshCache(
    did: Did,
    getDoc: () => Promise<DidDocument | null>,
  ): Promise<void> {
    const doc = await getDoc();
    if (doc) {
      await this.cacheDid(did, doc);
    }
  }

  async clearEntry(did: Did): Promise<void> {
    await this.redis.del(cacheKey(did));
  }

  clear(): Promise<void> {
    return Promise.reject(new Error("RedisDidCache does not support clear"));
  }
}
