import type { ApiMeta } from "@skillbridge/shared";
import type { Response } from "express";

export function createApiMeta(response: Response): ApiMeta {
  const requestId = response.getHeader("X-Request-Id");

  if (typeof requestId !== "string") {
    throw new Error("Request ID middleware must run before API handlers.");
  }

  return { requestId };
}
