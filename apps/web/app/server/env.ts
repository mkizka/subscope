import { fromError } from "zod-validation-error";
import { z } from "zodV4";

const isProduction = process.env.NODE_ENV === "production" && !process.env.E2E;

const match = <Prod, Default>({ prod, dev }: { prod: Prod; dev: Default }) => {
  return isProduction ? prod : dev;
};

const DEVELOPMENT_PRIVATE_KEY =
  "LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk1JR0hBZ0VBTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEJHMHdhd0lCQVFRZ1hoS1ZMc2pwVSszSm9wd2kKcjhUcjBBVXVMNTNyRzR6V2duQkNSZUNRQjdTaFJBTkNBQVRaNzlHaGQxYnphVVpHb1lzcitLRVJxNnIyUXZJZApRQXZ4ZUpqRkdMbDJ0TDRmZUhSWmVkc3NxZjdDNUpjdGZWN2hKd2hYOG5ackxjYXU3OWtEQ25PTQotLS0tLUVORCBQUklWQVRFIEtFWS0tLS0tCg==";

const DEVELOPMENT_COOKIE_SECRET =
  "9k+IXwNgwmTlwte3xCOm+iy1qhUkKku7+wUpveFPe9y2";

const DEVELOPMENT_ADMIN_API_TOKEN =
  "sP3M1s3vK7jvA0pZ2bUuC5mD8qL4xN6tR9wE1yH0aB2c";

const DEVELOPMENT_VAPID_PUBLIC_KEY =
  "BE-yfiTXTZBW7fGBJFpzslYpc1PUzl_aUvcOV70r1V7cU2jvzvpLW1m3LJiwXUCqItMcvIACzVOPsTtM6sgoKRM";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]),
    PORT: z.coerce.number().default(3000),
    LOG_LEVEL: z
      .enum(["debug", "info", "warn", "error"])
      .default(match({ prod: "info", dev: "debug" })),
    REDIS_URL: z.url(),
    PUBLIC_URL: match({
      prod: z.url(),
      dev: z.url().default("http://127.0.0.1:3000"),
    }),
    APPVIEW_URL: match({
      prod: z.url(),
      dev: z.url().default("http://localhost:3001"),
    }),
    APPVIEW_DID: z
      .templateLiteral(["did:", z.string(), ":", z.string()])
      .optional(),
    // openssl rand -base64 33
    COOKIE_SECRET: match({
      prod: z.string().min(32),
      dev: z.string().min(32).default(DEVELOPMENT_COOKIE_SECRET),
    }),
    // openssl ecparam -name prime256v1 -genkey | openssl pkcs8 -topk8 -nocrypt | openssl base64 -A
    PRIVATE_KEY_ES256_B64: match({
      prod: z.string(),
      dev: z.string().default(DEVELOPMENT_PRIVATE_KEY),
    }),
    // openssl rand -base64 33
    ADMIN_API_TOKEN: match({
      prod: z.string().min(32).optional(),
      dev: z.string().min(32).default(DEVELOPMENT_ADMIN_API_TOKEN),
    }),
    // npx web-push generate-vapid-keys
    VAPID_PUBLIC_KEY: match({
      prod: z.string().optional(),
      dev: z.string().default(DEVELOPMENT_VAPID_PUBLIC_KEY),
    }),
    TERMS_URL: z.url().optional(),
    ATPROTO_PLC_URL: z.string().default("https://plc.directory"),
    ATPROTO_HANDLE_RESOLVER_URL: z.url().optional(),
    BLUESKY_ENTRYWAY_URL: z.url().default("https://bsky.social"),
    DATABASE_URL: z.url(),
  })
  .transform((val) => ({
    ...val,
    isProduction,
    APPVIEW_DID:
      val.APPVIEW_DID ??
      `did:web:${encodeURIComponent(new URL(val.APPVIEW_URL).host)}`,
  }));

export const env = (() => {
  try {
    return schema.parse(process.env);
  } catch (e) {
    throw fromError(e);
  }
})();

export type Env = typeof env;
