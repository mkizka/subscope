import type { Env } from "./env.js";

export const testEnv = {
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  PORT: 3003,
  PLC_URL: "https://plc.directory",
  DATABASE_URL: "postgresql://postgres:password@localhost:5432/postgres",
  REDIS_URL: "redis://localhost:6379",
  TAP_URL: "http://localhost:2480",
  JETSTREAM_URL: "https://jetstream.us-east.bsky.network",
  RELAY_URL: "https://relay1.us-east.bsky.network",
  MODERATION_URL: "https://mod.bsky.app",
  DATABASE_POOL_MAX: 32,
  VAPID_PUBLIC_KEY: undefined,
  VAPID_PRIVATE_KEY: undefined,
  VAPID_SUBJECT: undefined,
} satisfies Env;
