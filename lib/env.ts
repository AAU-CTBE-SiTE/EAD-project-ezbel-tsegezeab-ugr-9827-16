/**
 * Validated public runtime environment configuration.
 * All backend traffic MUST go through the Spring Cloud API Gateway.
 */

export type AuthMode = "cookie" | "memory";

function normalizeBaseUrl(raw: string | undefined): string {
  const fallback = "http://localhost:8080";
  const value = (raw ?? fallback).trim();
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function normalizeAuthMode(raw: string | undefined): AuthMode {
  return raw === "memory" ? "memory" : "cookie";
}

export const env = {
  apiBaseUrl: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
  appName: process.env.NEXT_PUBLIC_APP_NAME?.trim() || "StayEase",
  appTagline:
    process.env.NEXT_PUBLIC_APP_TAGLINE?.trim() || "A Stay to Remember",
  authMode: normalizeAuthMode(process.env.NEXT_PUBLIC_AUTH_MODE),
} as const;
