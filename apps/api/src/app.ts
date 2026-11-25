import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import pino from "pino";
import { pinoHttp } from "pino-http";
import type { AppConfig } from "./config/env.js";
import type { RegisterLearner } from "./modules/identity/services/learner-registration.service.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { registerRoutes } from "./routes/index.js";

export interface AppDependencies {
  config: Pick<AppConfig, "NODE_ENV" | "CORS_ORIGIN">;
  isDatabaseConnected: () => boolean;
  registerLearner?: RegisterLearner;
}

export function createApp(dependencies: AppDependencies): Express {
  const app = express();
  const logger = pino({
    level: dependencies.config.NODE_ENV === "test" ? "silent" : "info"
  });

  app.disable("x-powered-by");
  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      customProps: (_request, response) => ({
        requestId: response.getHeader("X-Request-Id")
      })
    })
  );
  app.use(helmet());
  app.use(
    cors({
      origin: dependencies.config.CORS_ORIGIN,
      credentials: true
    })
  );
  app.use(express.json({ limit: "1mb" }));

  registerRoutes(app, dependencies);

  return app;
}
