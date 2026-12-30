"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button, ErrorMessage, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  getDefaultRouteForRole,
  getSafeRedirectPath,
  pickFieldErrors,
} from "@/lib/auth";
import { APP_ROUTES } from "@/lib/constants";
import {
  isStrongPassword,
  isValidEmail,
  normalizePhone,
} from "@/lib/validation";
import { ApiError } from "@/services";

interface RegisterErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

const REGISTER_ERROR_KEYS = [
  "fullName",
  "email",
  "phone",
  "password",
  "confirmPassword",
] as const;

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();

  const safeNext = getSafeRedirectPath(searchParams.get("next"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<{
    message: string;
    requiresLogin: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: keyof RegisterErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!isValidEmail(email)) {
      next.email = "Please enter a valid email address.";
    }
    if (!normalizePhone(phone)) {
      next.phone =
        "Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344) or international number.";
    }
    if (!isStrongPassword(password)) {
      next.password =
        "Use at least 8 characters including letters and numbers.";
    }
    if (confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setSuccessNotice(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: normalizePhone(phone) ?? phone.trim(),
        password,
      });

      if (result.authenticated && result.user) {
        setSuccessNotice({
          message: "Your StayEase account has been created. Redirecting...",
          requiresLogin: false,
        });
        const destination = safeNext ?? getDefaultRouteForRole(result.user.role);
        router.replace(destination);
      } else {
        setSuccessNotice({
          message:
            "Your StayEase account has been created. Please sign in with your new credentials to continue.",
          requiresLogin: true,
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = pickFieldErrors(err.fieldErrors, REGISTER_ERROR_KEYS);
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to create your account right now. Please ensure the API Gateway is running."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const loginHref = safeNext
    ? `${APP_ROUTES.login}?next=${encodeURIComponent(safeNext)}`
    : APP_ROUTES.login;

  if (successNotice?.requiresLogin) {
    return (
      <div className="space-y-5">
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-4 text-status-green-fg"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold">Account created</p>
            <p className="mt-1 text-xs leading-relaxed opacity-95">
              {successNotice.message}
            </p>
          </div>
        </div>
        <Link
          href={loginHref}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <span>Proceed to Sign In</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
      {successNotice ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-status-green-fg"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <p className="text-sm font-medium">{successNotice.message}</p>
        </div>
      ) : null}

      {submitError ? (
        <ErrorMessage title="Unable to create account" message={submitError} />
      ) : null}

      <Input
        label="Full name"
        autoComplete="name"
        required
        placeholder="Your full name"
        value={fullName}
        error={errors.fullName}
        onChange={(e) => {
          setFullName(e.target.value);
          clearFieldError("fullName");
        }}
      />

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
        label="Phone number"
        type="tel"
        autoComplete="tel"
        required
        placeholder="+251 911 223 344"
        value={phone}
        error={errors.phone}
        onChange={(e) => {
          setPhone(e.target.value);
          clearFieldError("phone");
        }}
      />

      <Input
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        required
        placeholder="At least 8 characters"
        value={password}
        error={errors.password}
        hint="Include both letters and numbers."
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

      <Input
        label="Confirm password"
        type={showConfirmPassword ? "text" : "password"}
        autoComplete="new-password"
        required
        placeholder="Re-enter your password"
        value={confirmPassword}
        error={errors.confirmPassword}
        onChange={(e) => {
          setConfirmPassword(e.target.value);
          clearFieldError("confirmPassword");
        }}
        rightElement={
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
            className="cursor-pointer rounded p-1 text-muted transition-colors hover:text-foreground"
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        }
      />

      <div className="pt-2">
        <Button
          type="submit"
          size="lg"
          isLoading={isSubmitting}
          disabled={Boolean(successNotice)}
          rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          className="w-full"
        >
          Create account
        </Button>
      </div>

      <p className="pt-2 text-center text-xs text-muted">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
