"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { getSafeRedirectPath } from "@/lib/auth";
import { APP_ROUTES } from "@/lib/constants";
import { env } from "@/lib/env";
import {
  ApiError,
  authService,
  clearInMemoryAccessToken,
  registerUnauthorizedHandler,
} from "@/services";
import type {
  AuthUser,
  LoginRequest,
  RegisterCustomerRequest,
} from "@/types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface RegisterResult {
  authenticated: boolean;
  user: AuthUser | null;
}

export interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionExpired: boolean;
  login: (payload: LoginRequest) => Promise<AuthUser>;
  register: (payload: RegisterCustomerRequest) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  clearSessionExpired: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_EXEMPT_PREFIXES = [
  APP_ROUTES.login,
  APP_ROUTES.register,
  APP_ROUTES.unauthorized,
] as const;

function isAuthExemptPath(pathname: string): boolean {
  return AUTH_EXEMPT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isValidAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuthUser>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.trim().length > 0 &&
    typeof candidate.email === "string" &&
    (candidate.role === "ADMIN" ||
      candidate.role === "RECEPTIONIST" ||
      candidate.role === "CUSTOMER")
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [sessionExpired, setSessionExpired] = useState(false);

  const statusRef = useRef<AuthStatus>("loading");
  const pathnameRef = useRef<string>(pathname);
  const handlingUnauthorizedRef = useRef(false);
  const verifyingSessionRef = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (pathname === APP_ROUTES.login) {
      handlingUnauthorizedRef.current = false;
    }
  }, [pathname]);

  // Bootstrap current session on mount using GET /api/v1/auth/me.
  // Never infinite-loads and never fabricates authentication on error.
  useEffect(() => {
    let ignore = false;

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (ignore) return;
        if (isValidAuthUser(currentUser)) {
          setUser(currentUser);
          setStatus("authenticated");
          setSessionExpired(false);
        } else {
          clearInMemoryAccessToken();
          setUser(null);
          setStatus("unauthenticated");
        }
      })
      .catch(() => {
        if (ignore) return;
        clearInMemoryAccessToken();
        setUser(null);
        setStatus("unauthenticated");
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Global 401 handler with concurrency deduplication, session verification, and loop guards.
  // Verifies against GET /api/v1/auth/me before logging out so a transient/secondary 401
  // never falsely kicks an active administrator out of their session.
  useEffect(() => {
    const expireAndRedirect = () => {
      if (handlingUnauthorizedRef.current) return;
      handlingUnauthorizedRef.current = true;
      clearInMemoryAccessToken();
      setUser(null);
      setStatus("unauthenticated");
      setSessionExpired(true);

      const currentPath =
        typeof window !== "undefined"
          ? window.location.pathname
          : pathnameRef.current;
      const rawCurrent =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : currentPath;
      const safeNext = getSafeRedirectPath(rawCurrent);
      const loginUrl = safeNext
        ? `${APP_ROUTES.login}?reason=expired&next=${encodeURIComponent(safeNext)}`
        : `${APP_ROUTES.login}?reason=expired`;

      router.replace(loginUrl);
    };

    const handleUnauthorized = () => {
      if (handlingUnauthorizedRef.current) return;

      const currentPath =
        typeof window !== "undefined"
          ? window.location.pathname
          : pathnameRef.current;

      // Avoid redirect loops on auth routes.
      if (isAuthExemptPath(currentPath)) {
        clearInMemoryAccessToken();
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      // Only redirect as "session expired" when a user session actually existed.
      if (statusRef.current !== "authenticated") {
        clearInMemoryAccessToken();
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      // Deduplicate concurrent 401 checks against Auth Service /me.
      if (verifyingSessionRef.current) return;

      verifyingSessionRef.current = authService
        .getCurrentUser()
        .then((currentUser) => {
          if (isValidAuthUser(currentUser)) {
            setUser(currentUser);
            return true;
          }
          expireAndRedirect();
          return false;
        })
        .catch((err) => {
          if (err instanceof ApiError && err.status === 401) {
            expireAndRedirect();
            return false;
          }
          // Network or 5xx error on verification must not falsely destroy an active session.
          return true;
        })
        .finally(() => {
          verifyingSessionRef.current = null;
        });
    };

    registerUnauthorizedHandler(handleUnauthorized);
    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [router]);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
    handlingUnauthorizedRef.current = false;
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const currentUser = await authService.getCurrentUser();
      if (isValidAuthUser(currentUser)) {
        setUser(currentUser);
        setStatus("authenticated");
        setSessionExpired(false);
        return currentUser;
      }
      clearInMemoryAccessToken();
      setUser(null);
      setStatus("unauthenticated");
      return null;
    } catch {
      clearInMemoryAccessToken();
      setUser(null);
      setStatus("unauthenticated");
      return null;
    }
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<AuthUser> => {
    const response = await authService.login(payload);
    if (!isValidAuthUser(response?.user)) {
      clearInMemoryAccessToken();
      throw new ApiError({
        status: 500,
        error: "Invalid Auth Response",
        message:
          "The authentication service did not return a valid user profile.",
      });
    }

    handlingUnauthorizedRef.current = false;
    setUser(response.user);
    setStatus("authenticated");
    setSessionExpired(false);
    return response.user;
  }, []);

  const register = useCallback(
    async (payload: RegisterCustomerRequest): Promise<RegisterResult> => {
      const response = await authService.register(payload);
      const returnedUser = isValidAuthUser(response?.user)
        ? response.user
        : null;

      // Support auto-login ONLY when an authenticated session is actually present.
      if (env.authMode === "memory") {
        if (response?.accessToken && returnedUser) {
          handlingUnauthorizedRef.current = false;
          setUser(returnedUser);
          setStatus("authenticated");
          setSessionExpired(false);
          return { authenticated: true, user: returnedUser };
        }
        return { authenticated: false, user: returnedUser };
      }

      // In HttpOnly cookie mode, verify with GET /api/v1/auth/me before treating as signed in.
      try {
        const verifiedUser = await authService.getCurrentUser();
        if (isValidAuthUser(verifiedUser)) {
          handlingUnauthorizedRef.current = false;
          setUser(verifiedUser);
          setStatus("authenticated");
          setSessionExpired(false);
          return { authenticated: true, user: verifiedUser };
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          return { authenticated: false, user: returnedUser };
        }
        // If verification cannot reach the gateway, stay unauthenticated and let user sign in.
      }

      return { authenticated: false, user: returnedUser };
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
      // Clear local authentication state even if backend logout fails or cookie expired.
    } finally {
      handlingUnauthorizedRef.current = false;
      clearInMemoryAccessToken();
      setUser(null);
      setStatus("unauthenticated");
      setSessionExpired(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated" && user !== null,
      isLoading: status === "loading",
      sessionExpired,
      login,
      register,
      logout,
      refreshUser,
      clearSessionExpired,
    }),
    [
      user,
      status,
      sessionExpired,
      login,
      register,
      logout,
      refreshUser,
      clearSessionExpired,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
