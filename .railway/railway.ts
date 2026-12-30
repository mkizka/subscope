import {
  defineRailway,
  github,
  image,
  postgres,
  preserve,
  project,
  redis,
  service,
  volume,
} from "railway/iac";

const region = "asia-southeast1-eqsg3a";

const app = (target: "appview" | "web" | "worker", watch: string[]) => ({
  source: github("mkizka/subscope", { branch: "main" }),
  build: {
    watchPatterns: [
      `/apps/${target}/**/*`,
      "/packages/client/**/*",
      "/packages/common/**/*",
      ...watch,
      "pnpm-lock.yaml",
      "Dockerfile",
    ],
  },
  healthcheck: "/health",
  healthcheckTimeout: 900,
  replicas: { [region]: 1 },
});

const deploy = (cpu: number) => ({
  restartPolicyType: "ALWAYS" as const,
  limitOverride: { containers: { cpu, memoryBytes: 1_000_000_000 } },
});

export default defineRailway(() => {
  const db = postgres("Postgres", {
    region,
    image: "ghcr.io/railwayapp-templates/postgres-ssl:18",
  });
  db.deploy = {
    ...db.deploy,
    limitOverride: { containers: { memoryBytes: 512_000_000 } },
  };
  const dbData = volume("postgres-volume", { region, sizeMB: 100_000 });
  const cache = redis("Redis", { region, image: "redis:8.12-alpine" });

  const tapData = volume("tap-data", { region, sizeMB: 5000 });
  const tap = service("Tap", {
    source: image("ghcr.io/bluesky-social/indigo/tap:0.1"),
    replicas: { [region]: 1 },
    volumeMounts: { "/data": tapData },
    env: {
      TAP_DATABASE_URL: "sqlite:///data/tap.db",
      TAP_METRICS_LISTEN: ":6009",
      TAP_COLLECTION_FILTERS: "app.bsky.*",
      TAP_OUTBOX_CAPACITY: "1000",
      TAP_RESYNC_PARALLELISM: "2",
    },
  });

  const atblob = service("ATBlob", {
    source: image("ghcr.io/mkizka/atblob:0.6"),
    replicas: { [region]: 1 },
    domains: ["cdn.subsco.me"],
    env: {
      PORT: "8080",
      DID_CACHE: "redis",
      BLOB_CACHE_MAX_BYTES: "0",
      BLOB_FETCH_TIMEOUT: "30000",
      REDIS_URL: cache.env.REDIS_URL,
    },
  });

  const tapUrl = "http://${{Tap.RAILWAY_PRIVATE_DOMAIN}}:2480";

  const appview = service("Appview", {
    ...app("appview", ["/packages/db/**/*"]),
    deploy: deploy(2),
    domains: ["appview.subsco.me"],
    env: {
      BUILD_TARGET: "appview",
      DATABASE_URL: db.env.DATABASE_URL,
      REDIS_URL: cache.env.REDIS_URL,
      PUBLIC_URL: "https://${{RAILWAY_PUBLIC_DOMAIN}}",
      BLOB_PROXY_URL: "https://${{ATBlob.RAILWAY_PUBLIC_DOMAIN}}",
    },
  });

  const web = service("Web", {
    ...app("web", ["/packages/db/**/*"]),
    deploy: deploy(1),
    domains: ["alpha.subsco.me"],
    env: {
      BUILD_TARGET: "web",
      DATABASE_URL: db.env.DATABASE_URL,
      REDIS_URL: cache.env.REDIS_URL,
      PUBLIC_URL: "https://${{RAILWAY_PUBLIC_DOMAIN}}",
      APPVIEW_URL: "https://${{Appview.RAILWAY_PUBLIC_DOMAIN}}",
      COOKIE_SECRET: preserve(),
      PRIVATE_KEY_ES256_B64: preserve(),
      ADMIN_API_TOKEN: preserve(),
      VAPID_PUBLIC_KEY: "${{Worker.VAPID_PUBLIC_KEY}}",
      TERMS_URL:
        "https://gist.github.com/mkizka/086797c7d65af82950eee120d4601f37",
    },
  });

  const worker = service("Worker", {
    ...app("worker", ["/packages/db/**/*"]),
    deploy: { ...deploy(2), drainingSeconds: 60 },
    env: {
      BUILD_TARGET: "worker",
      DATABASE_URL: db.env.DATABASE_URL,
      REDIS_URL: cache.env.REDIS_URL,
      TAP_URL: tapUrl,
      VAPID_PUBLIC_KEY: preserve(),
      VAPID_PRIVATE_KEY: preserve(),
      VAPID_SUBJECT: preserve(),
    },
  });

  const prometheusData = volume("prometheus-data", { region, sizeMB: 2000 });
  const prometheus = service("Prometheus", {
    source: github("mkizka/subscope", {
      branch: "main",
      rootDirectory: "/.railway/prometheus",
    }),
    build: { watchPatterns: ["/.railway/prometheus/**/*"] },
    replicas: { [region]: 1 },
    volumeMounts: { "/prometheus": prometheusData },
  });

  const grafanaData = volume("grafana-data", { region, sizeMB: 500 });
  const grafana = service("Grafana", {
    source: github("mkizka/subscope", {
      branch: "main",
      rootDirectory: "/.railway/grafana",
    }),
    build: { watchPatterns: ["/.railway/grafana/**/*"] },
    replicas: { [region]: 1 },
    domains: ["grafana.subsco.me"],
    volumeMounts: { "/var/lib/grafana": grafanaData },
    env: {
      GF_SECURITY_ADMIN_PASSWORD: preserve(),
    },
  });

  return project("Subscope", {
    resources: [
      db,
      dbData,
      cache,
      tapData,
      tap,
      atblob,
      appview,
      web,
      worker,
      prometheusData,
      prometheus,
      grafanaData,
      grafana,
    ],
  });
});
