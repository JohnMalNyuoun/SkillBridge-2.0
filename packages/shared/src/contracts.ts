export interface ApiMeta {
  requestId: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface ApiFieldError {
  field: string;
  message: string;
  code?: string;
}

export interface ApiErrorDetails {
  fields?: ApiFieldError[];
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetails;
  };
  meta: ApiMeta;
}

export type ApiResponse<T> =
  | ApiSuccessResponse<T>
  | ApiErrorResponse;

export interface PaginationQuery {
  page: number;
  pageSize: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface HealthResponse {
  status: "ok";
  service: "skillbridge-api";
  timestamp: string;
}

export interface LivenessResponse {
  status: "alive";
  service: "skillbridge-api";
  timestamp: string;
}

export interface ReadinessResponse {
  status: "ready";
  service: "skillbridge-api";
  timestamp: string;
  dependencies: {
    database: "connected";
  };
}
