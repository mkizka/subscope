import type { Did, DidDocument } from "@atproto/did";
import { Redis } from "ioredis";

const TTL_SECONDS = 24 * 60 * 60;

const cacheKey = (did: Did) => `did-document-store:${did}`;

export class RedisDidDocumentStore {
  private readonly redis: Redis;

  constructor(env: { REDIS_URL: string }) {
    this.redis = new Redis(env.REDIS_URL, { lazyConnect: true });
  }

  async get(did: Did) {
    const json = await this.redis.get(cacheKey(did));
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    return json ? (JSON.parse(json) as DidDocument) : undefined;
  }

  async set(did: Did, doc: DidDocument) {
    await this.redis.set(cacheKey(did), JSON.stringify(doc), "EX", TTL_SECONDS);
  }

  async del(did: Did) {
    await this.redis.del(cacheKey(did));
  }
}
