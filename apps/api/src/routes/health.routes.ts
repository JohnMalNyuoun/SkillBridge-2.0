import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  LivenessResponse,
  ReadinessResponse
} from "@skillbridge/shared";
import { Router, type RequestHandler } from "express";
import { createApiMeta } from "../utils/apiResponse.js";

export function createHealthRouter(
  isDatabaseConnected: () => boolean
): Router {
  const router = Router();

  const livenessHandler: RequestHandler = (_request, response) => {
    const data: LivenessResponse = {
      status: "alive",
      service: "skillbridge-api",
      timestamp: new Date().toISOString()
    };
    const body: ApiSuccessResponse<LivenessResponse> = {
      success: true,
      data,
      meta: createApiMeta(response)
    };

    response.status(200).json(body);
  };

  const readinessHandler: RequestHandler = (_request, response) => {
    if (!isDatabaseConnected()) {
      const body: ApiErrorResponse = {
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "The API is not ready because the database is disconnected.",
          details: {
            fields: [
              {
                field: "database",
                code: "DATABASE_DISCONNECTED",
                message: "MongoDB is not connected."
              }
            ]
          }
        },
        meta: createApiMeta(response)
      };

      response.status(503).json(body);
      return;
    }

    const data: ReadinessResponse = {
      status: "ready",
      service: "skillbridge-api",
      timestamp: new Date().toISOString(),
      dependencies: {
        database: "connected"
      }
    };
    const body: ApiSuccessResponse<ReadinessResponse> = {
      success: true,
      data,
      meta: createApiMeta(response)
    };

    response.status(200).json(body);
  };

  router.get("/live", livenessHandler);
  router.get("/ready", readinessHandler);
  router.get("/", readinessHandler);

  return router;
}
