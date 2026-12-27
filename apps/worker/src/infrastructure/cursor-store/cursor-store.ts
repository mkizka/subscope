import { Redis } from "ioredis";

import type { ICursorStore } from "../../application/interfaces/external/cursor-store.js";
import type { Env } from "../../shared/env.js";

const cursorKey = (url: string) => `cursor:${url}`;

export class CursorStore implements ICursorStore {
  private readonly redis: Redis;

  constructor(env: Pick<Env, "REDIS_URL">) {
    this.redis = new Redis(env.REDIS_URL, { lazyConnect: true });
  }

  async getCursor(url: string) {
    const cursor = await this.redis.get(cursorKey(url));
    return cursor === null ? undefined : Number(cursor);
  }

  async setCursor(url: string, cursor: number) {
    await this.redis.set(cursorKey(url), cursor);
  }
}
