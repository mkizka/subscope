import type { Did } from "@atproto/did";
import type { DidCache, DidResolverOpts } from "@atproto/identity";
import {
  DidNotFoundError as AtprotoDidNotFoundError,
  DidResolver as AtprotoDidResolver,
} from "@atproto/identity";

import { asHandle } from "../../domain/handle.js";
import {
  DidNotFoundError,
  DidResolutionError,
  type IDidResolver,
} from "../../interface/did-resolver.js";
import type { ILoggerManager, Logger } from "../../interface/logger.js";
import type { IMetricReporter } from "../../interface/metric.js";

class Resolver extends AtprotoDidResolver {
  constructor(
    options: DidResolverOpts,
    private readonly metricReporter: IMetricReporter,
  ) {
    super(options);
  }

  async resolveNoCheck(did: Did): Promise<unknown> {
    this.metricReporter.increment("resolve_did_request_total");
    return await super.resolveNoCheck(did);
  }
}

export class DidResolver implements IDidResolver {
  private readonly resolver: Resolver;
  private readonly logger: Logger;
  private readonly metricReporter: IMetricReporter;

  constructor({
    env,
    loggerManager,
    didCache,
    metricReporter,
  }: {
    env: { PLC_URL: string };
    loggerManager: ILoggerManager;
    didCache: DidCache;
    metricReporter: IMetricReporter;
  }) {
    this.metricReporter = metricReporter;
    this.resolver = new Resolver(
      { didCache, plcUrl: env.PLC_URL },
      metricReporter,
    );
    this.logger = loggerManager.createLogger("DidResolver");
  }

  async resolve(did: Did) {
    try {
      const data = await this.resolver.resolveAtprotoData(did);
      return {
        signingKey: data.signingKey,
        handle: asHandle(data.handle),
        pds: new URL(data.pds),
      };
    } catch (error) {
      this.metricReporter.increment("resolve_did_error_total");
      this.logger.warn(error, `Failed to resolve DID: ${did}`);
      if (error instanceof AtprotoDidNotFoundError) {
        throw new DidNotFoundError(did);
      }
      throw new DidResolutionError(did);
    }
  }
}
