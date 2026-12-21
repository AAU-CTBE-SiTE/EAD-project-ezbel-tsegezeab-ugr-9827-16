"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button, ErrorMessage, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  getDefaultRouteForRole,
  getSafeRedirectPath,
  pickFieldErrors,
} from "@/lib/auth";
import { APP_ROUTES } from "@/lib/constants";
import { isValidEmail } from "@/lib/validation";
import { ApiError } from "@/services";

interface LoginErrors {
  email?: string;
  password?: string;
}

const LOGIN_ERROR_KEYS = ["email", "password"] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, sessionExpired, clearSessionExpired } = useAuth();

  const safeNext = getSafeRedirectPath(searchParams.get("next"));
  const showExpiredNotice =
    searchParams.get("reason") === "expired" || sessionExpired;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: keyof LoginErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): LoginErrors => {
    const next: LoginErrors = {};
    if (!isValidEmail(email)) {
      next.email = "Please enter a valid email address.";
    }
    // Login validates presence only (never trim password or impose creation rules).
    if (password.length === 0) {
      next.password = "Please enter your password.";
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);
    clearSessionExpired();

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const authenticatedUser = await login({
        email: email.trim(),
        password,
      });

      const destination = safeNext ?? getDefaultRouteForRole(authenticatedUser.role);
      setSuccessMessage("Signed in successfully. Redirecting...");
      router.replace(destination);
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = pickFieldErrors(err.fieldErrors, LOGIN_ERROR_KEYS);
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        if (err.status === 401) {
          setSubmitError(
            err.message || "Invalid email or password. Please try again."
          );
        } else {
          setSubmitError(err.message);
        }
      } else {
        setSubmitError(
          "Unable to sign in right now. Please verify your credentials and ensure the API Gateway is running."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const registerHref = safeNext
    ? `${APP_ROUTES.register}?next=${encodeURIComponent(safeNext)}`
    : APP_ROUTES.register;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
      {showExpiredNotice && !submitError && !successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-status-amber-border bg-status-amber-bg px-4 py-3 text-status-amber-fg"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold">Session expired</p>
            <p className="mt-0.5 text-xs opacity-90">
              For your security, your session has ended. Please sign in again to
              continue.
            </p>
          </div>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-status-green-fg"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <p className="text-sm font-medium">{successMessage}</p>
        </div>
      ) : null}

      {submitError ? (
        <ErrorMessage title="Unable to sign in" message={submitError} />
      ) : null}

      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        value={email}
        error={errors.email}
        onChange={(e) => {
          setEmail(e.target.value);
          clearFieldError("email");
        }}
      />

      <Input
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        required
        placeholder="Enter your password"
        value={password}
        error={errors.password}
        onChange={(e) => {
          setPassword(e.target.value);
          clearFieldError("password");
        }}
        rightElement={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="cursor-pointer rounded p-1 text-muted transition-colors hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        }
      />

      <div className="flex justify-end">
        <Link
          href={APP_ROUTES.contact}
          className="text-xs font-medium text-muted transition-colors hover:text-primary"
        >
          Need help signing in?
        </Link>
      </div>

      <Button
        type="submit"
        size="lg"
        isLoading={isSubmitting}
        disabled={Boolean(successMessage)}
        rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        className="w-full"
      >
        Sign in
      </Button>

      <p className="pt-2 text-center text-xs text-muted">
        New to StayEase?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-primary hover:underline"
        >
          Get started
        </Link>
      </p>
    </form>
  );
}
