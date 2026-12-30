"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorMessage,
  Input,
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { pickFieldErrors } from "@/lib/auth";
import { isStrongPassword, normalizePhone } from "@/lib/validation";
import { ApiError, authService } from "@/services";

const PROFILE_KEYS = ["fullName", "phone"] as const;
const PASSWORD_KEYS = ["currentPassword", "newPassword"] as const;

/**
 * Reusable personal profile + password management component.
 * Shared by both /dashboard/settings (Profile tab) and /profile (Customer Portal).
 */
export function ProfileSettingsForm() {
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [profileErrors, setProfileErrors] = useState<
    Partial<Record<(typeof PROFILE_KEYS)[number], string>>
  >({});
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<
    Partial<Record<(typeof PASSWORD_KEYS)[number] | "confirmNewPassword", string>>
  >({});
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);

  if (!user) return null;

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileSuccess(null);
    setProfileError(null);

    const next: Partial<Record<(typeof PROFILE_KEYS)[number], string>> = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (phone.trim() && !normalizePhone(phone)) {
      next.phone =
        "Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344) or international number.";
    }
    setProfileErrors(next);
    if (Object.keys(next).length > 0) return;

    setProfileSaving(true);
    try {
      await authService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() ? normalizePhone(phone) ?? phone.trim() : undefined,
      });
      await refreshUser();
      setProfileSuccess("Your profile has been updated.");
    } catch (err) {
      if (err instanceof ApiError) {
        setProfileErrors((prev) => ({
          ...prev,
          ...pickFieldErrors(err.fieldErrors, PROFILE_KEYS),
        }));
        setProfileError(err.message);
      } else {
        setProfileError(
          "Unable to update profile right now. Please ensure the API Gateway is running."
        );
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordSuccess(null);
    setPasswordError(null);

    const next: Partial<
      Record<(typeof PASSWORD_KEYS)[number] | "confirmNewPassword", string>
    > = {};
    if (!currentPassword) {
      next.currentPassword = "Enter your current password.";
    }
    if (!isStrongPassword(newPassword)) {
      next.newPassword =
        "Use at least 8 characters including letters and numbers.";
    }
    if (confirmNewPassword !== newPassword) {
      next.confirmNewPassword = "New passwords do not match.";
    }
    setPasswordErrors(next);
    if (Object.keys(next).length > 0) return;

    setPasswordSaving(true);
    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordSuccess("Your password has been updated.");
    } catch (err) {
      if (err instanceof ApiError) {
        setPasswordErrors((prev) => ({
          ...prev,
          ...pickFieldErrors(err.fieldErrors, PASSWORD_KEYS),
        }));
        setPasswordError(err.message);
      } else {
        setPasswordError(
          "Unable to update password right now. Please ensure the API Gateway is running."
        );
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
          <div>
            <CardTitle className="font-sans text-base font-semibold">
              Personal profile
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              Update your account details stored in the StayEase Auth Service.
            </CardDescription>
          </div>
          <ShieldCheck
            className="h-5 w-5 shrink-0 text-primary/70"
            aria-hidden="true"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            noValidate
            className="space-y-4"
          >
            {profileSuccess ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-sm font-medium text-status-green-fg"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{profileSuccess}</span>
              </div>
            ) : null}
            {profileError ? (
              <ErrorMessage
                title="Unable to save profile"
                message={profileError}
              />
            ) : null}

            <Input
              label="Full name"
              required
              value={fullName}
              error={profileErrors.fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setProfileErrors((prev) => ({ ...prev, fullName: undefined }));
              }}
            />

            <Input
              label="Email address"
              type="email"
              value={user.email}
              disabled
              hint="Email address is managed by the authentication service."
            />

            <Input
              label="Phone number"
              type="tel"
              placeholder="+251 911 223 344 (optional)"
              value={phone}
              error={profileErrors.phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setProfileErrors((prev) => ({ ...prev, phone: undefined }));
              }}
            />

            <div className="pt-2">
              <Button type="submit" isLoading={profileSaving}>
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-sans text-base font-semibold">
            Change password
          </CardTitle>
          <CardDescription className="text-xs">
            Choose a strong password with at least 8 characters, letters, and
            numbers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => void handleChangePassword(e)}
            noValidate
            className="space-y-4"
          >
            {passwordSuccess ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-sm font-medium text-status-green-fg"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{passwordSuccess}</span>
              </div>
            ) : null}
            {passwordError ? (
              <ErrorMessage
                title="Unable to update password"
                message={passwordError}
              />
            ) : null}

            <Input
              label="Current password"
              type={showPasswords ? "text" : "password"}
              autoComplete="current-password"
              required
              value={currentPassword}
              error={passwordErrors.currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setPasswordErrors((prev) => ({
                  ...prev,
                  currentPassword: undefined,
                }));
              }}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                  className="cursor-pointer rounded p-1 text-muted hover:text-foreground"
                >
                  {showPasswords ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              }
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="New password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                required
                value={newPassword}
                error={passwordErrors.newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPasswordErrors((prev) => ({
                    ...prev,
                    newPassword: undefined,
                  }));
                }}
              />
              <Input
                label="Confirm new password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmNewPassword}
                error={passwordErrors.confirmNewPassword}
                onChange={(e) => {
                  setConfirmNewPassword(e.target.value);
                  setPasswordErrors((prev) => ({
                    ...prev,
                    confirmNewPassword: undefined,
                  }));
                }}
              />
            </div>

            <div className="pt-2">
              <Button type="submit" isLoading={passwordSaving}>
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
