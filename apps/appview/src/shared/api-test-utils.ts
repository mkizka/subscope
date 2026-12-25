import { once } from "node:events";
import type { AddressInfo } from "node:net";

import { asDid } from "@atproto/did";
import { Client } from "@atproto/lex";
import { asClassArgs } from "@gyaku/di";
import type { databaseFactory } from "@repo/common/infrastructure";
import {
  InMemoryDidCache,
  InMemoryDidResolver,
  InMemoryHandleResolver,
  InMemoryJobQueue,
  InMemoryJobScheduler,
} from "@repo/common-dev";
import { testSetup } from "@repo/test-utils";
import express from "express";
import { onTestFinished } from "vitest";

import type { Env } from "./env.js";
import { createAppRegistry } from "./registry.js";

const testEnv = {
  NODE_ENV: "test",
  LOG_LEVEL: "error",
  PORT: 3001,
  PLC_URL: "https://plc.directory",
  PUBLIC_URL: "https://example.com",
  BLOB_PROXY_URL: "https://example.com",
  SERVICE_DID: "did:web:example.com",
  DATABASE_URL: "postgresql://postgres:password@localhost:5432/postgres",
  REDIS_URL: "redis://localhost:6379",
} satisfies Env;

// prettier-ignore
const apiTestRegistry = createAppRegistry(testEnv)
  .replaceService("jobQueue", asClassArgs(InMemoryJobQueue))
  .replaceService("jobScheduler", asClassArgs(InMemoryJobScheduler))
  .replaceService("didCache", asClassArgs(InMemoryDidCache))
  .replaceService("didResolver", asClassArgs(InMemoryDidResolver))
  .replaceService("atprotoHandleResolver", asClassArgs(InMemoryHandleResolver))
  .replaceValue("tokenVerifier", { verify: ({ request }: { request: Request }) => {
    const did = request.headers.get("authorization")?.replace(/^Bearer /, "");
    return Promise.resolve(did ? { did: asDid(did) } : null);
  } });

export const setupApiTest = async (
  db: ReturnType<typeof databaseFactory> = testSetup.ctx.db,
) => {
  const services = await apiTestRegistry.replaceValue("db", db).resolve();
  const server = express().use(services.lexRouter).listen(0);
  await once(server, "listening");
  onTestFinished(() => {
    server.close();
  });
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const { port } = server.address() as AddressInfo;
  const url = `http://localhost:${port}`;
  const createClient = () => new Client(url);
  const client = createClient();
  const loginAs = (did: string, target = client) => {
    target.headers.set("authorization", `Bearer ${did}`);
  };
  return {
    url,
    client,
    createClient,
    loginAs,
    jobScheduler: services.jobScheduler,
    didResolver: services.didResolver,
    atprotoHandleResolver: services.atprotoHandleResolver,
  };
};
