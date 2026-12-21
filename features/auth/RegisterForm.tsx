"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button, ErrorMessage, Input } from "@/components/ui";
import { APP_ROUTES } from "@/lib/constants";
import { isStrongPassword, isValidEmail, isValidPhone } from "@/lib/validation";
import { ApiError, authService } from "@/services";

interface RegisterErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!isValidEmail(email)) {
      next.email = "Please enter a valid email address.";
    }
    if (!isValidPhone(phone)) {
      next.phone = "Please enter a valid phone number.";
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

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      // Session context and automatic customer redirect will be wired in Phase 3.
      setSubmitError(
        "Registration succeeded with the gateway. Automatic sign-in and customer portal routing will be enabled in Phase 3."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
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

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
      {submitError ? (
        <ErrorMessage title="Registration notice" message={submitError} />
      ) : null}

      <Input
        label="Full name"
        autoComplete="name"
        required
        placeholder="Your full name"
        value={fullName}
        error={errors.fullName}
        onChange={(e) => setFullName(e.target.value)}
      />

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
        label="Phone number"
        type="tel"
        autoComplete="tel"
        required
        placeholder="+1 555 010 0100"
        value={phone}
        error={errors.phone}
        onChange={(e) => setPhone(e.target.value)}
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

      <Input
        label="Confirm password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        required
        placeholder="Re-enter your password"
        value={confirmPassword}
        error={errors.confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      <div className="pt-2">
        <Button
          type="submit"
          size="lg"
          isLoading={isSubmitting}
          rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          className="w-full"
        >
          Create account
        </Button>
      </div>

      <p className="pt-2 text-center text-xs text-muted">
        Already have an account?{" "}
        <Link
          href={APP_ROUTES.login}
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
