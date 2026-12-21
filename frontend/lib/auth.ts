import { APP_ROUTES } from "@/lib/constants";
import type { AuthUser, UserRole } from "@/types";

const INTERNAL_BASE_ORIGIN = "https://stayease.local";

/**
 * Auth-related paths that should not be used as post-login redirect targets
 * to avoid redirect loops.
 */
const DISALLOWED_REDIRECT_PREFIXES = [
  APP_ROUTES.login,
  APP_ROUTES.register,
  "/unauthorized",
] as const;

/**
 * Portal routes reserved for future phases that do not exist yet.
 * All planned StayEase routes are now implemented.
 */
const UNIMPLEMENTED_ROUTE_PREFIXES: readonly string[] = [];

function startsWithPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Validates that a redirect target is a safe, relative, currently implemented
 * in-app path. Rejects external URLs, protocol-relative URLs, backslashes,
 * control characters, auth loop targets, and unimplemented future routes.
 */
export function isSafeRedirectPath(rawPath: string | null | undefined): boolean {
  if (typeof rawPath !== "string") return false;

  const trimmed = rawPath.trim();
  if (!trimmed || !trimmed.startsWith("/")) return false;
  if (trimmed.startsWith("//")) return false;
  if (trimmed.includes("\\")) return false;
  // Reject ASCII control characters (including CR/LF/NUL/TAB)
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed, INTERNAL_BASE_ORIGIN);
  } catch {
    return false;
  }

  if (parsed.origin !== INTERNAL_BASE_ORIGIN) return false;
  if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
    return false;
  }

  if (
    DISALLOWED_REDIRECT_PREFIXES.some((prefix) =>
      startsWithPrefix(parsed.pathname, prefix)
    )
  ) {
    return false;
  }

  if (
    UNIMPLEMENTED_ROUTE_PREFIXES.some((prefix) =>
      startsWithPrefix(parsed.pathname, prefix)
    )
  ) {
    return false;
  }

  return true;
}

/**
 * Returns a normalized safe relative path if valid, otherwise null.
 */
export function getSafeRedirectPath(
  rawPath: string | null | undefined
): string | null {
  if (!isSafeRedirectPath(rawPath)) return null;
  const trimmed = (rawPath as string).trim();
  const parsed = new URL(trimmed, INTERNAL_BASE_ORIGIN);
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * Returns the default post-login destination for a role.
 * Currently targets only implemented Phase 2 routes so redirects never 404.
 * Update once Phase 4 (/dashboard) and Phase 12 (/my-reservations) land.
 */
export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return APP_ROUTES.dashboard;
    case "RECEPTIONIST":
      return APP_ROUTES.dashboard;
    case "CUSTOMER":
      return APP_ROUTES.customerReservations;
  }
}

export interface RolePortalLink {
  label: string;
  href: string;
}

/**
 * Returns a role-specific application link.
 */
export function getRolePortalLink(role: UserRole): RolePortalLink | null {
  switch (role) {
    case "ADMIN":
    case "RECEPTIONIST":
      return { label: "Dashboard", href: APP_ROUTES.dashboard };
    case "CUSTOMER":
      return {
        label: "My Reservations",
        href: APP_ROUTES.customerReservations,
      };
  }
}

/**
 * UX-only role check helper. Actual authorization is enforced by Spring Security.
 */
export function hasRequiredRole(
  user: Pick<AuthUser, "role"> | null | undefined,
  allowedRoles: readonly UserRole[]
): boolean {
  if (!user) return false;
  if (allowedRoles.length === 0) return true;
  return allowedRoles.includes(user.role);
}

/**
 * Extracts only allowed field-error keys from a structured backend error payload.
 */
export function pickFieldErrors<K extends string>(
  fieldErrors: Record<string, string> | undefined,
  allowedKeys: readonly K[]
): Partial<Record<K, string>> {
  if (!fieldErrors) return {};
  const allowed = new Set<string>(allowedKeys);
  const picked: Partial<Record<K, string>> = {};
  for (const [key, message] of Object.entries(fieldErrors)) {
    if (allowed.has(key) && typeof message === "string" && message.trim()) {
      picked[key as K] = message;
    }
  }
  return picked;
}
