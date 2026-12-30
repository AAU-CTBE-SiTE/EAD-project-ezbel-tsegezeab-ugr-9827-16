"use client";

import { useEffect, useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ErrorMessage, SkeletonBlock } from "@/components/ui";
import { ApiError, settingsService } from "@/services";
import type { PropertySettingsDto } from "@/types";

function formatPropertyAddress(property: PropertySettingsDto): string {
  const parts = [property.address, property.city, property.country]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(", ") : "Not specified in property settings";
}

function formatReceptionHours(property: PropertySettingsDto): string {
  const checkIn = property.checkInTime?.trim();
  const checkOut = property.checkOutTime?.trim();
  if (checkIn && checkOut) {
    return `Check-in from ${checkIn} · Check-out until ${checkOut}`;
  }
  if (checkIn) {
    return `Check-in from ${checkIn}`;
  }
  if (checkOut) {
    return `Check-out until ${checkOut}`;
  }
  return "Not specified in property settings";
}

export function HospitalityDeskInfo() {
  const [property, setProperty] = useState<PropertySettingsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    settingsService
      .getProperty()
      .then((data) => {
        if (ignore) return;
        setProperty(data);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setProperty(null);
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load property contact details from the StayEase API Gateway."
        );
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading property contact details"
        className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-card"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-start gap-3.5">
            <SkeletonBlock className="h-10 w-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-3.5 w-28" />
              <SkeletonBlock className="h-3.5 w-56" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !property) {
    return (
      <ErrorMessage
        title="Unable to load hospitality desk details"
        message={
          error ??
          "Property contact information is currently unavailable. Please try again shortly."
        }
        onRetry={handleRetry}
      />
    );
  }

  const contactDetails = [
    {
      icon: MapPin,
      label: "Property address",
      value: formatPropertyAddress(property),
    },
    {
      icon: Phone,
      label: "Front desk phone",
      value: property.phone?.trim() || "Not specified in property settings",
    },
    {
      icon: Mail,
      label: "Reservations email",
      value: property.email?.trim() || "Not specified in property settings",
    },
    {
      icon: Clock,
      label: "Reception hours",
      value: formatReceptionHours(property),
    },
  ] as const;

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8">
      <div className="border-b border-border/70 pb-4">
        <p className="text-base font-semibold text-primary">
          {property.hotelName}
        </p>
        {property.tagline?.trim() ? (
          <p className="mt-1 text-xs text-muted">{property.tagline}</p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {contactDetails.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage text-primary">
                <Icon className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  {item.label}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed break-words text-muted">
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
