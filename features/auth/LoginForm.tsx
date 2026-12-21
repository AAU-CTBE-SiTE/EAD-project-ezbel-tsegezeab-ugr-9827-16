"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button, ErrorMessage, Input } from "@/components/ui";
import { APP_ROUTES } from "@/lib/constants";
import { isValidEmail } from "@/lib/validation";
import { ApiError, authService } from "@/services";

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): LoginErrors => {
    const next: LoginErrors = {};
    if (!isValidEmail(email)) {
      next.email = "Please enter a valid email address.";
    }
    if (password.trim().length < 6) {
      next.password = "Please enter your password (at least 6 characters).";
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.login({
        email: email.trim(),
        password,
      });
      // Session context, protected route redirection, and role-aware navigation
      // will be wired in Phase 3 (Authentication).
      setSubmitError(
        "Authentication succeeded with the gateway, but session routing is scheduled to be enabled in Phase 3."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to sign in right now. Please verify your credentials and ensure the API Gateway is running."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
      {submitError ? (
        <ErrorMessage title="Sign-in notice" message={submitError} />
      ) : null}

      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Input
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        required
        placeholder="Enter your password"
        value={password}
        error={errors.password}
        onChange={(e) => setPassword(e.target.value)}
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
        rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        className="w-full"
      >
        Sign in
      </Button>

      <p className="pt-2 text-center text-xs text-muted">
        New to StayEase?{" "}
        <Link
          href={APP_ROUTES.register}
          className="font-semibold text-primary hover:underline"
        >
          Get started
        </Link>
      </p>
    </form>
  );
}
