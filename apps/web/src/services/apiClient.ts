import type {
  ApiResponse,
  ApiErrorCode
} from "@skillbridge/shared";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1";

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const body = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !body.success) {
    if (!body.success) {
      throw new ApiClientError(body.error.code, body.error.message);
    }
    throw new ApiClientError("INTERNAL_ERROR", "The request could not be completed.");
  }

  return body.data;
}
