import type { Express } from "express";
import { errorHandler, notFoundHandler } from "../middleware/errors.js";
import type { RegisterLearner } from "../modules/identity/services/learner-registration.service.js";
import { createAuthRouter } from "../modules/identity/routes/auth.routes.js";
import { createHealthRouter } from "./health.routes.js";

export interface ApiRouteDependencies {
  isDatabaseConnected: () => boolean;
  registerLearner?: RegisterLearner;
}

export function registerRoutes(
  app: Express,
  dependencies: ApiRouteDependencies
): void {
  app.use(
    "/api/v1/health",
    createHealthRouter(dependencies.isDatabaseConnected)
  );
  app.use("/api/v1/auth", createAuthRouter(dependencies.registerLearner));
  app.use("/api/v1", notFoundHandler);
  app.use(notFoundHandler);
  app.use(errorHandler);
}
