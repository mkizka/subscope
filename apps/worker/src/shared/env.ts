import { z } from "zod";
import { fromError } from "zod-validation-error";

const match = <Prod, Default>({ prod, dev }: { prod: Prod; dev: Default }) => {
  return process.env.NODE_ENV === "production" ? prod : dev;
};

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]),
  LOG_LEVEL: z
    .enum(["debug", "info", "warn", "error", "silent"])
    .default(match({ prod: "info", dev: "debug" })),
  PORT: z.coerce.number().default(3003),
  PLC_URL: z.url().default("https://plc.directory"),
  ATPROTO_HANDLE_RESOLVER_URL: z.url().optional(),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  TAP_URL: match({
    prod: z.url(),
    dev: z.url().default("http://localhost:2480"),
  }),
  JETSTREAM_URL: z.url().default("https://jetstream.us-east.bsky.network"),
  RELAY_URL: z.url().default("https://relay1.us-east.bsky.network"),
  MODERATION_URL: z.url().default("https://mod.bsky.app"),
  VAPID_PUBLIC_KEY: match({
    prod: z.string().optional(),
    dev: z
      .string()
      .default(
        "BE-yfiTXTZBW7fGBJFpzslYpc1PUzl_aUvcOV70r1V7cU2jvzvpLW1m3LJiwXUCqItMcvIACzVOPsTtM6sgoKRM",
      ),
  }),
  VAPID_PRIVATE_KEY: match({
    prod: z.string().optional(),
    dev: z.string().default("04xf8iXz4kTTsD3pErGesfVeof-iD8OjyNO6eGNR868"),
  }),
  VAPID_SUBJECT: match({
    prod: z.string().optional(),
    dev: z.string().default("mailto:dev@example.com"),
  }),
  DATABASE_POOL_MAX: z.coerce.number().default(32),
});

export type Env = z.infer<typeof schema>;

export const env = (() => {
  try {
    return schema.parse(process.env);
  } catch (e) {
    throw fromError(e);
  }
})();
