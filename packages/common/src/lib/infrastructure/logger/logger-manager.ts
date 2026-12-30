import { pino } from "pino";

import type { ILoggerManager, LogLevel } from "../../interface/logger.js";

export class LoggerManager implements ILoggerManager {
  private readonly rootLogger;

  constructor(env: { LOG_LEVEL: LogLevel | "silent" }) {
    this.rootLogger = pino({
      customLevels: {
        error: 50,
        warn: 40,
        info: 30,
        debug: 20,
      },
      useOnlyCustomLevels: true,
      level: env.LOG_LEVEL,
      // disable pid and hostname in logs
      base: null,
      formatters: {
        level: (label) => ({ level: label }),
      },
    });
  }

  createLogger(name: string) {
    return this.rootLogger.child({ name });
  }
}
