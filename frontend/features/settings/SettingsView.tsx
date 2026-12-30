"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorMessage,
  Input,
  LoadingState,
  Textarea,
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { pickFieldErrors } from "@/lib/auth";
import { isValidEmail, normalizePhone } from "@/lib/validation";
import { ApiError, settingsService } from "@/services";
import type { PropertySettingsDto, UserPreferencesDto } from "@/types";
import { ProfileSettingsForm } from "./ProfileSettingsForm";

type SettingsTab = "property" | "profile" | "preferences";

const PROPERTY_KEYS = [
  "hotelName",
  "tagline",
  "description",
  "email",
  "phone",
  "address",
  "city",
  "country",
  "checkInTime",
  "checkOutTime",
  "currency",
  "timezone",
] as const;

const PREFERENCE_TOGGLES: readonly {
  key: keyof UserPreferencesDto;
  label: string;
  description: string;
}[] = [
  {
    key: "emailNotifications",
    label: "Email notifications",
    description: "Receive operational updates and account notices by email.",
  },
  {
    key: "reservationAlerts",
    label: "Reservation alerts",
    description: "Be notified of new bookings, confirmations, and cancellations.",
  },
  {
    key: "dailySummaryReport",
    label: "Daily summary report",
    description: "Receive a daily snapshot of arrivals, departures, and occupancy.",
  },
  {
    key: "compactTables",
    label: "Compact tables",
    description: "Prefer tighter row spacing across operational workspace tables.",
  },
];

function PropertySettingsTab({ canEdit }: { canEdit: boolean }) {
  const [form, setForm] = useState<PropertySettingsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [errors, setErrors] = useState<
    Partial<Record<(typeof PROPERTY_KEYS)[number], string>>
  >({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    settingsService
      .getProperty()
      .then((response) => {
        if (ignore) return;
        setForm(response);
        setLoadError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setForm(null);
        if (err instanceof ApiError) {
          setLoadError(err.message);
        } else {
          setLoadError(
            "Unable to load property settings from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !canEdit) return;

    setSuccess(null);
    setSaveError(null);

    const next: Partial<Record<(typeof PROPERTY_KEYS)[number], string>> = {};
    if (form.hotelName.trim().length < 2) {
      next.hotelName = "Hotel name is required.";
    }
    if (!isValidEmail(form.email)) {
      next.email = "Enter a valid contact email.";
    }
    if (form.phone.trim() && !normalizePhone(form.phone)) {
      next.phone =
        "Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344) or international number.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const normalizedPhone = form.phone.trim()
        ? normalizePhone(form.phone) ?? form.phone.trim()
        : "";
      const saved = await settingsService.updateProperty({
        ...form,
        phone: normalizedPhone,
      });
      setForm(saved);
      setSuccess("Property settings have been saved.");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors((prev) => ({
          ...prev,
          ...pickFieldErrors(err.fieldErrors, PROPERTY_KEYS),
        }));
        setSaveError(err.message);
      } else {
        setSaveError(
          "Unable to save property settings right now. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-8">
        <LoadingState message="Loading property settings..." size="md" />
      </Card>
    );
  }

  if (loadError || !form) {
    return (
      <ErrorMessage
        title="Unable to load property settings"
        message={loadError ?? "Property settings were not returned by the backend."}
        onRetry={() => {
          setLoading(true);
          setLoadError(null);
          setReloadKey((prev) => prev + 1);
        }}
      />
    );
  }

  const updateField = <K extends keyof PropertySettingsDto>(
    key: K,
    value: PropertySettingsDto[K]
  ) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="font-sans text-base font-semibold">
            Property details
          </CardTitle>
          <CardDescription className="mt-1 text-xs">
            {canEdit
              ? "Manage hotel identity, contact details, and operational defaults."
              : "Read-only view of property settings. Only administrators may update these values."}
          </CardDescription>
        </div>
        <ShieldCheck
          className="h-5 w-5 shrink-0 text-primary/70"
          aria-hidden="true"
        />
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => void handleSave(e)}
          noValidate
          className="space-y-4"
        >
          {success ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-sm font-medium text-status-green-fg"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          ) : null}
          {saveError ? (
            <ErrorMessage title="Unable to save changes" message={saveError} />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Hotel name"
              required
              disabled={!canEdit}
              value={form.hotelName}
              error={errors.hotelName}
              onChange={(e) => updateField("hotelName", e.target.value)}
            />
            <Input
              label="Tagline"
              disabled={!canEdit}
              value={form.tagline}
              error={errors.tagline}
              onChange={(e) => updateField("tagline", e.target.value)}
            />
          </div>

          <Textarea
            label="Description"
            rows={3}
            disabled={!canEdit}
            value={form.description}
            error={errors.description}
            onChange={(e) => updateField("description", e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Contact email"
              type="email"
              required
              disabled={!canEdit}
              value={form.email}
              error={errors.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
            <Input
              label="Contact phone"
              type="tel"
              disabled={!canEdit}
              value={form.phone}
              error={errors.phone}
              onChange={(e) => updateField("phone", e.target.value)}
            />
          </div>

          <Input
            label="Address"
            disabled={!canEdit}
            value={form.address}
            error={errors.address}
            onChange={(e) => updateField("address", e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="City"
              disabled={!canEdit}
              value={form.city}
              onChange={(e) => updateField("city", e.target.value)}
            />
            <Input
              label="Country"
              disabled={!canEdit}
              value={form.country}
              onChange={(e) => updateField("country", e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Check-in time"
              placeholder="14:00"
              disabled={!canEdit}
              value={form.checkInTime}
              onChange={(e) => updateField("checkInTime", e.target.value)}
            />
            <Input
              label="Check-out time"
              placeholder="12:00"
              disabled={!canEdit}
              value={form.checkOutTime}
              onChange={(e) => updateField("checkOutTime", e.target.value)}
            />
            <Input
              label="Currency"
              placeholder="USD"
              disabled={!canEdit}
              value={form.currency}
              onChange={(e) => updateField("currency", e.target.value)}
            />
            <Input
              label="Timezone"
              placeholder="UTC"
              disabled={!canEdit}
              value={form.timezone}
              onChange={(e) => updateField("timezone", e.target.value)}
            />
          </div>

          {canEdit ? (
            <div className="pt-2">
              <Button type="submit" isLoading={saving}>
                Save changes
              </Button>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function PreferencesTab() {
  const [prefs, setPrefs] = useState<UserPreferencesDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    settingsService
      .getPreferences()
      .then((response) => {
        if (ignore) return;
        setPrefs(response);
        setLoadError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setPrefs(null);
        if (err instanceof ApiError) {
          setLoadError(err.message);
        } else {
          setLoadError(
            "Unable to load workspace preferences from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleSave = async () => {
    if (!prefs) return;
    setSuccess(null);
    setSaveError(null);
    setSaving(true);

    try {
      const saved = await settingsService.updatePreferences(prefs);
      setPrefs(saved);
      setSuccess("Preferences saved.");
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError(err.message);
      } else {
        setSaveError("Unable to save preferences right now.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-8">
        <LoadingState message="Loading preferences..." size="md" />
      </Card>
    );
  }

  if (loadError || !prefs) {
    return (
      <ErrorMessage
        title="Unable to load preferences"
        message={loadError ?? "Preferences were not returned by the backend."}
        onRetry={() => {
          setLoading(true);
          setLoadError(null);
          setReloadKey((prev) => prev + 1);
        }}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-sans text-base font-semibold">
          Workspace preferences
        </CardTitle>
        <CardDescription className="text-xs">
          Manage notification and display preferences synced with your account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {success ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-sm font-medium text-status-green-fg"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        ) : null}
        {saveError ? (
          <ErrorMessage title="Unable to save preferences" message={saveError} />
        ) : null}

        <div className="divide-y divide-border/70">
          {PREFERENCE_TOGGLES.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-muted">{item.description}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) =>
                  setPrefs((prev) =>
                    prev ? { ...prev, [item.key]: e.target.checked } : prev
                  )
                }
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-primary"
              />
            </label>
          ))}
        </div>

        <div className="pt-2">
          <Button onClick={() => void handleSave()} isLoading={saving}>
            Save preferences
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SettingsView() {
  const { user } = useAuth();
  const canEditProperty = user?.role === "ADMIN";
  const [activeTab, setActiveTab] = useState<SettingsTab>("property");

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: "property", label: "Property" },
    { id: "profile", label: "Profile" },
    { id: "preferences", label: "Preferences" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          The details that make you, you.
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Manage your property, personal profile, and workspace preferences.
        </p>
      </div>

      {/* Tabs matching settings.png */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex gap-6 border-b border-border/80"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative cursor-pointer pb-3 text-sm font-medium transition-colors ${
                isActive
                  ? "text-primary"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {tab.label}
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-primary"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="max-w-3xl">
        {activeTab === "property" ? (
          <PropertySettingsTab canEdit={canEditProperty} />
        ) : activeTab === "profile" ? (
          <ProfileSettingsForm />
        ) : (
          <PreferencesTab />
        )}
      </div>
    </div>
  );
}
