import "dotenv/config";
import pino from "pino";
import { createApp } from "./app.js";
import { loadConfig } from "./config/env.js";
import {
  connectToDatabase,
  disconnectFromDatabase,
  getDatabaseDiagnostics,
  isDatabaseConnected,
  registerDatabaseEvents
} from "./database/connection.js";

async function startServer(): Promise<void> {
  const config = loadConfig();
  const logger = pino({
    level: config.NODE_ENV === "test" ? "silent" : "info"
  });
  const app = createApp({
    config,
    isDatabaseConnected
  });
  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, "SkillBridge API is listening.");
  });

  registerDatabaseEvents(logger);

  let isShuttingDown = false;
  let databaseRetryTimer: NodeJS.Timeout | undefined;
  let databaseConnectionTask: Promise<void> = Promise.resolve();

  function attemptDatabaseConnection(): void {
    if (isShuttingDown) {
      return;
    }

    databaseConnectionTask = connectToDatabase(config.MONGODB_URI)
      .then(() => {
        if (config.NODE_ENV === "development") {
          logger.info(
            { database: getDatabaseDiagnostics() },
            "Development-only MongoDB connection diagnostic."
          );
        }
        logger.info("MongoDB is ready.");
      })
      .catch((error: unknown) => {
        logger.error(
          { err: error },
          "MongoDB connection failed; readiness remains unavailable."
        );
        if (!isShuttingDown) {
          databaseRetryTimer = setTimeout(attemptDatabaseConnection, 5000);
        }
      });
  }

  async function finishShutdown(serverError?: Error): Promise<void> {
    if (serverError) {
      logger.error({ err: serverError }, "HTTP server shutdown failed.");
      process.exitCode = 1;
    }

    await databaseConnectionTask;

    try {
      await disconnectFromDatabase();
      logger.info("MongoDB disconnected.");
    } catch (error: unknown) {
      logger.error({ err: error }, "MongoDB disconnection failed.");
      process.exitCode = 1;
    }
  }

  function shutdown(signal: NodeJS.Signals): void {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;
    logger.info({ signal }, "Graceful shutdown started.");
    if (databaseRetryTimer) {
      clearTimeout(databaseRetryTimer);
    }
    server.close((error) => {
      void finishShutdown(error);
    });
  }

  attemptDatabaseConnection();
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

const startupLogger = pino();

startServer().catch((error: unknown) => {
  startupLogger.fatal({ err: error }, "SkillBridge API startup failed.");
  process.exitCode = 1;
});
