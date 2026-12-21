import { env } from "@/lib/env";
import type { ApiErrorResponse } from "@/types";

export class ApiError extends Error {
  public readonly status: number;
  public readonly error: string;
  public readonly code?: string;
  public readonly fieldErrors?: Record<string, string>;
  public readonly path?: string;

  constructor(payload: ApiErrorResponse) {
    super(payload.message || payload.error || "Request failed");
    this.name = "ApiError";
    this.status = payload.status;
    this.error = payload.error;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors;
    this.path = payload.path;
  }
}

/**
 * In-memory access token holder.
 * Used ONLY when NEXT_PUBLIC_AUTH_MODE="memory" during coordination with the backend.
 * Recommended production mode is "cookie" (HttpOnly, Secure, SameSite=Lax issued by Gateway/Auth Service).
 */
let inMemoryAccessToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setInMemoryAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function clearInMemoryAccessToken(): void {
  inMemoryAccessToken = null;
}

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
  /** Disable triggering the global expired-session handler (e.g. on /login or /auth/me check). */
  skipUnauthorizedCallback?: boolean;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  const fallback: ApiErrorResponse = {
    status: response.status,
    error: response.statusText || "Request Error",
    message:
      response.status === 0
        ? "Unable to reach the StayEase API Gateway."
        : `Request failed with status ${response.status}.`,
  };

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return new ApiError(fallback);
  }

  try {
    const data = (await response.json()) as Partial<ApiErrorResponse>;
    return new ApiError({
      timestamp: data.timestamp,
      status: data.status ?? response.status,
      error: data.error ?? fallback.error,
      message: data.message ?? fallback.message,
      path: data.path,
      code: data.code,
      fieldErrors: data.fieldErrors,
    });
  } catch {
    return new ApiError(fallback);
  }
}

/**
 * Centralized HTTP client targeting ONLY the Spring Cloud API Gateway.
 * Do not pass absolute microservice URLs to this client.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  if (/^https?:\/\//i.test(path)) {
    throw new Error(
      "Direct service URLs are disallowed. Use gateway-relative API paths (e.g. /api/v1/rooms)."
    );
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  const {
    body,
    headers: customHeaders,
    skipAuth = false,
    skipUnauthorizedCallback = false,
    ...rest
  } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (body !== undefined && !(body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!skipAuth && env.authMode === "memory" && inMemoryAccessToken) {
    headers.set("Authorization", `Bearer ${inMemoryAccessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      credentials: env.authMode === "cookie" ? "include" : "same-origin",
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError({
      status: 0,
      error: "Network Error",
      message:
        "Unable to connect to the StayEase API Gateway. Please ensure the backend gateway is running and CORS is configured.",
    });
  }

  if (!response.ok) {
    const apiError = await parseErrorResponse(response);
    if (
      response.status === 401 &&
      !skipAuth &&
      !skipUnauthorizedCallback &&
      unauthorizedHandler
    ) {
      unauthorizedHandler();
    }
    throw apiError;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
