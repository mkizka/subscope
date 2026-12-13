import type { Did, DidDocument } from "@atproto/did";
import Keyv from "keyv";

import { createKeyvRedis } from "../keyv-redis/keyv-redis.js";

const DAY = 24 * 60 * 60 * 1000;

export class RedisDidDocumentStore {
  private readonly cache: Keyv<DidDocument>;

  constructor(env: { REDIS_URL: string }) {
    this.cache = new Keyv({
      namespace: "did-document-store",
      // https://github.com/jaredwray/keyv/issues/1255
      useKeyPrefix: false,
      store: createKeyvRedis<DidDocument>(env.REDIS_URL),
    });
  }

  async get(did: Did) {
    return await this.cache.get(did);
  }

  async set(did: Did, doc: DidDocument) {
    await this.cache.set(did, doc, DAY);
  }

  async del(did: Did) {
    await this.cache.delete(did);
  }
}
