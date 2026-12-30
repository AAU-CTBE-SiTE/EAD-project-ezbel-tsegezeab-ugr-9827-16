"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  Clock,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Button, Modal, StatusBadge } from "@/components/ui";
import { useAuth } from "@/hooks";
import { USER_ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { staffService } from "@/services";
import type { StaffDto } from "@/types";

export interface StaffDetailModalProps {
  open: boolean;
  staff: StaffDto | null;
  onClose: () => void;
  onEdit: (staff: StaffDto) => void;
  onToggleActive: (staff: StaffDto) => void;
  isUpdatingStatus: boolean;
}

export function StaffDetailModal({
  open,
  staff,
  onClose,
  onEdit,
  onToggleActive,
  isUpdatingStatus,
}: StaffDetailModalProps) {
  const { user: loggedInUser } = useAuth();
  const [freshStaff, setFreshStaff] = useState<StaffDto | null>(null);

  useEffect(() => {
    if (!open || !staff) return;
    let ignore = false;

    staffService
      .getById(staff.id)
      .then((response) => {
        if (ignore) return;
        setFreshStaff(response);
      })
      .catch(() => {
        // Keep last loaded staff record when refresh fails.
      });

    return () => {
      ignore = true;
    };
  }, [open, staff]);

  const current =
    open && staff ? (freshStaff?.id === staff.id ? freshStaff : staff) : null;

  if (!current) return null;

  const isSelf = Boolean(
    loggedInUser &&
      (loggedInUser.id === current.id ||
        loggedInUser.email.toLowerCase() === current.email.toLowerCase())
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={current.fullName}
      description={USER_ROLE_LABELS[current.role]}
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Button
            variant={current.active ? "danger" : "outline"}
            size="sm"
            disabled={isSelf && current.active}
            title={
              isSelf && current.active
                ? "You cannot deactivate your own account."
                : undefined
            }
            isLoading={isUpdatingStatus}
            onClick={() => onToggleActive(current)}
          >
            {current.active ? "Deactivate account" : "Activate account"}
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              size="sm"
              onClick={() => onEdit(current)}
              leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Edit staff
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge
            label={USER_ROLE_LABELS[current.role]}
            tone={current.role === "ADMIN" ? "blue" : "green"}
          />
          <StatusBadge
            label={current.active ? "Active" : "Inactive"}
            tone={current.active ? "green" : "red"}
          />
        </div>

        <div className="space-y-2.5 rounded-lg border border-border bg-background/60 p-4 text-sm text-foreground">
          <p className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
            <span className="break-all">{current.email}</span>
          </p>
          {current.phone ? (
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
              <span className="tabular-nums">{current.phone}</span>
            </p>
          ) : null}
          <p className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
            <span>Role: {USER_ROLE_LABELS[current.role]}</span>
          </p>
          {current.department ? (
            <p className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
              <span>Department: {current.department}</span>
            </p>
          ) : null}
          {current.jobTitle ? (
            <p className="flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 shrink-0 text-primary/75" aria-hidden="true" />
              <span>Title: {current.jobTitle}</span>
            </p>
          ) : null}
          {current.lastLoginAt ? (
            <p className="flex items-center gap-2.5 text-xs text-muted">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Last sign-in:{" "}
                {formatDate(current.lastLoginAt, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
