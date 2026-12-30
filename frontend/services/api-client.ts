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

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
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

  const json: unknown = await response.json();
  return normalizePagePayload(json) as T;
}

/**
 * Aligns Spring Data PageImpl (`number`) and PagedModel (`page: { number, ... }`)
 * payloads with StayEase's `PageResponse<T>` contract (`page`, `size`, `totalElements`, ...).
 */
function normalizePagePayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return payload;
  }
  const obj = payload as Record<string, unknown>;
  if (!Array.isArray(obj.content)) {
    return payload;
  }
  if (typeof obj.page === "number") {
    return payload;
  }
  if (typeof obj.number === "number" && typeof obj.totalElements === "number") {
    return {
      ...obj,
      page: obj.number,
    };
  }
  if (obj.page && typeof obj.page === "object" && !Array.isArray(obj.page)) {
    const meta = obj.page as Record<string, unknown>;
    if (typeof meta.number === "number" && typeof meta.totalElements === "number") {
      const totalPages =
        typeof meta.totalPages === "number" ? meta.totalPages : 0;
      const pageNum = meta.number;
      return {
        ...obj,
        page: pageNum,
        size: typeof meta.size === "number" ? meta.size : obj.content.length,
        totalElements: meta.totalElements,
        totalPages,
        first: pageNum <= 0,
        last: totalPages === 0 || pageNum >= totalPages - 1,
      };
    }
  }
  return payload;
}

export function uploadGatewayFile<T>(
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<T> {
  if (/^https?:\/\//i.test(path)) {
    return Promise.reject(
      new Error(
        "Direct service URLs are disallowed. Use gateway-relative API paths (e.g. /api/v1/rooms/images)."
      )
    );
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = env.authMode === "cookie";
    xhr.setRequestHeader("Accept", "application/json");

    if (env.authMode === "memory" && inMemoryAccessToken) {
      xhr.setRequestHeader("Authorization", `Bearer ${inMemoryAccessToken}`);
    }

    xhr.upload.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable || event.total <= 0) return;
      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onProgress(percent);
    };

    xhr.onerror = () => {
      reject(
        new ApiError({
          status: 0,
          error: "Network Error",
          message:
            "Unable to connect to the StayEase API Gateway while uploading the photo.",
        })
      );
    };

    xhr.onload = () => {
      let parsed: Partial<ApiErrorResponse> | null = null;
      try {
        if (xhr.responseText) {
          parsed = JSON.parse(xhr.responseText) as Partial<ApiErrorResponse>;
        }
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve(parsed as T);
        return;
      }

      if (xhr.status === 401 && unauthorizedHandler) {
        unauthorizedHandler();
      }

      reject(
        new ApiError({
          timestamp: parsed?.timestamp,
          status: parsed?.status ?? xhr.status,
          error: parsed?.error ?? (xhr.statusText || "Upload Error"),
          message:
            parsed?.message ??
            (xhr.status === 413
              ? "Image file is too large. Maximum allowed size is 5 MB."
              : `Upload failed with status ${xhr.status}.`),
          path: parsed?.path,
          code: parsed?.code,
          fieldErrors: parsed?.fieldErrors,
        })
      );
    };

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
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
