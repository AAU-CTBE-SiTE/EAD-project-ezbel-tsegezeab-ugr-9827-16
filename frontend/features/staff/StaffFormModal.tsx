"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  Select,
} from "@/components/ui";
import { pickFieldErrors } from "@/lib/auth";
import { useAuth } from "@/hooks";
import {
  isStrongPassword,
  isValidEmail,
  normalizePhone,
} from "@/lib/validation";
import { ApiError, staffService } from "@/services";
import type {
  CreateStaffRequest,
  StaffDto,
  StaffRole,
  UpdateStaffRequest,
} from "@/types";

export interface StaffFormModalProps {
  open: boolean;
  staff: StaffDto | null; // null = create mode
  onClose: () => void;
  onSaved: (saved: StaffDto, mode: "create" | "edit") => void;
}

const ROLE_OPTIONS = [
  { label: "Receptionist", value: "RECEPTIONIST" },
  { label: "Administrator", value: "ADMIN" },
] as const;

const ALLOWED_KEYS = [
  "fullName",
  "email",
  "phone",
  "role",
  "department",
  "jobTitle",
  "temporaryPassword",
] as const;

type StaffFieldKey = (typeof ALLOWED_KEYS)[number];
type StaffFormErrors = Partial<Record<StaffFieldKey, string>>;

export function StaffFormModal({
  open,
  staff,
  onClose,
  onSaved,
}: StaffFormModalProps) {
  const { user: loggedInUser } = useAuth();
  const isEdit = Boolean(staff);
  const isSelf = Boolean(
    isEdit &&
      staff &&
      loggedInUser &&
      (loggedInUser.id === staff.id ||
        loggedInUser.email.toLowerCase() === staff.email.toLowerCase())
  );

  const [fullName, setFullName] = useState(staff?.fullName ?? "");
  const [email, setEmail] = useState(staff?.email ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [role, setRole] = useState<StaffRole>(staff?.role ?? "RECEPTIONIST");
  const [department, setDepartment] = useState(staff?.department ?? "");
  const [jobTitle, setJobTitle] = useState(staff?.jobTitle ?? "");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<StaffFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: StaffFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): StaffFormErrors => {
    const next: StaffFormErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter the staff member's full name.";
    }
    if (!isEdit && !isValidEmail(email)) {
      next.email = "Please enter a valid work email address.";
    }
    if (phone.trim() && !normalizePhone(phone)) {
      next.phone =
        "Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344) or international number.";
    }
    if (!isEdit && !isStrongPassword(temporaryPassword)) {
      next.temporaryPassword =
        "Use at least 8 characters including letters and numbers.";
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
      if (isEdit && staff) {
        const payload: UpdateStaffRequest = {
          fullName: fullName.trim(),
          phone: phone.trim() ? normalizePhone(phone) ?? phone.trim() : undefined,
          role,
          department: department.trim() || undefined,
          jobTitle: jobTitle.trim() || undefined,
        };
        const saved = await staffService.update(staff.id, payload);
        onSaved(saved, "edit");
      } else {
        const payload: CreateStaffRequest = {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() ? normalizePhone(phone) ?? phone.trim() : undefined,
          role,
          department: department.trim() || undefined,
          jobTitle: jobTitle.trim() || undefined,
          temporaryPassword,
        };
        const saved = await staffService.create(payload);
        onSaved(saved, "create");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = pickFieldErrors(err.fieldErrors, ALLOWED_KEYS);
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to save staff account right now. Please ensure the Auth Service is reachable through the API Gateway."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit staff member" : "Add a staff member"}
      description={
        isEdit
          ? `Update role and account details for ${staff?.fullName ?? "this team member"}.`
          : "Create a staff account directly in the StayEase Auth Service."
      }
      size="md"
      closeOnBackdrop={!isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="staff-management-form"
            isLoading={isSubmitting}
          >
            {isEdit ? "Save changes" : "Add staff member"}
          </Button>
        </>
      }
    >
      <form
        id="staff-management-form"
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="space-y-4"
      >
        {submitError ? (
          <ErrorMessage
            title="Unable to save staff account"
            message={submitError}
          />
        ) : null}

        <Input
          label="Full name"
          required
          placeholder="Staff full name"
          value={fullName}
          error={errors.fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearFieldError("fullName");
          }}
        />

        <Input
          label="Work email"
          type="email"
          required={!isEdit}
          disabled={isEdit}
          placeholder="name@hotel.example"
          value={email}
          error={errors.email}
          hint={
            isEdit
              ? "Email cannot be edited from this form."
              : undefined
          }
          onChange={(e) => {
            setEmail(e.target.value);
            clearFieldError("email");
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Role"
            required
            disabled={isSelf}
            value={role}
            options={ROLE_OPTIONS}
            error={errors.role}
            hint={
              isSelf ? "You cannot change your own Administrator role." : undefined
            }
            onChange={(e) => {
              setRole(e.target.value as StaffRole);
              clearFieldError("role");
            }}
          />
          <Input
            label="Phone number"
            type="tel"
            placeholder="+251 911 223 344 (optional)"
            value={phone}
            error={errors.phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Department"
            placeholder="e.g. Front Desk"
            value={department}
            error={errors.department}
            onChange={(e) => {
              setDepartment(e.target.value);
              clearFieldError("department");
            }}
          />
          <Input
            label="Job title"
            placeholder="e.g. Senior Receptionist"
            value={jobTitle}
            error={errors.jobTitle}
            onChange={(e) => {
              setJobTitle(e.target.value);
              clearFieldError("jobTitle");
            }}
          />
        </div>

        {!isEdit ? (
          <Input
            label="Temporary password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Passed securely to the Auth Service to hash with BCrypt."
            value={temporaryPassword}
            error={errors.temporaryPassword}
            onChange={(e) => {
              setTemporaryPassword(e.target.value);
              clearFieldError("temporaryPassword");
            }}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Hide temporary password"
                    : "Show temporary password"
                }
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
        ) : null}
      </form>
    </Modal>
  );
}
