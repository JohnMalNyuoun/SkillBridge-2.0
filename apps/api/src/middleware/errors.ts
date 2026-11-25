import type {
  ApiErrorCode,
  ApiErrorDetails,
  ApiErrorResponse
} from "@skillbridge/shared";
import type {
  ErrorRequestHandler,
  RequestHandler
} from "express";
import { createApiMeta } from "../utils/apiResponse.js";

export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly details: ApiErrorDetails | undefined;

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    details?: ApiErrorDetails
  ) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const notFoundHandler: RequestHandler = (_request, _response, next) => {
  next(new HttpError(404, "NOT_FOUND", "API route not found."));
};

function isMalformedJsonError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "type" in error &&
    error.type === "entity.parse.failed"
  );
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request,
  response,
  next
) => {
  void next;
  const normalizedError = isMalformedJsonError(error)
    ? new HttpError(
        400,
        "VALIDATION_ERROR",
        "Request body must contain valid JSON."
      )
    : error instanceof HttpError
      ? error
      : new HttpError(
          500,
          "INTERNAL_ERROR",
          "An unexpected error occurred."
        );

  if (normalizedError.statusCode >= 500) {
    request.log.error({ err: error }, normalizedError.message);
  } else {
    request.log.warn({ err: error }, normalizedError.message);
  }

  const body: ApiErrorResponse = {
    success: false,
    error: {
      code: normalizedError.code,
      message: normalizedError.message,
      ...(normalizedError.details ? { details: normalizedError.details } : {})
    },
    meta: createApiMeta(response)
  };

  response.status(normalizedError.statusCode).json(body);
};
