"use client";

import { useState, type FormEvent } from "react";
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  Textarea,
} from "@/components/ui";
import { pickFieldErrors } from "@/lib/auth";
import { isValidEmail, normalizePhone } from "@/lib/validation";
import { ApiError, guestService } from "@/services";
import type {
  CreateGuestRequest,
  GuestDto,
  UpdateGuestRequest,
} from "@/types";

export interface GuestFormModalProps {
  open: boolean;
  guest: GuestDto | null; // null = create mode
  onClose: () => void;
  onSaved: (savedGuest: GuestDto, mode: "create" | "edit") => void;
}

const ALLOWED_FIELD_KEYS = [
  "fullName",
  "email",
  "phone",
  "address",
  "idDocumentNumber",
  "nationality",
  "notes",
] as const;

type GuestFieldKey = (typeof ALLOWED_FIELD_KEYS)[number];
type GuestFormErrors = Partial<Record<GuestFieldKey, string>>;

export function GuestFormModal({
  open,
  guest,
  onClose,
  onSaved,
}: GuestFormModalProps) {
  const isEdit = Boolean(guest);

  const [fullName, setFullName] = useState(guest?.fullName ?? "");
  const [email, setEmail] = useState(guest?.email ?? "");
  const [phone, setPhone] = useState(guest?.phone ?? "");
  const [address, setAddress] = useState(guest?.address ?? "");
  const [idDocumentNumber, setIdDocumentNumber] = useState(
    guest?.idDocumentNumber ?? ""
  );
  const [nationality, setNationality] = useState(guest?.nationality ?? "");
  const [notes, setNotes] = useState(guest?.notes ?? "");

  const [errors, setErrors] = useState<GuestFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: GuestFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): GuestFormErrors => {
    const next: GuestFormErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter the guest's full name.";
    }
    if (!isValidEmail(email)) {
      next.email = "Please enter a valid email address.";
    }
    if (!normalizePhone(phone)) {
      next.phone =
        "Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344) or international number.";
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
      const payload: CreateGuestRequest = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: normalizePhone(phone) ?? phone.trim(),
        address: address.trim() || undefined,
        idDocumentNumber: idDocumentNumber.trim() || undefined,
        nationality: nationality.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      if (isEdit && guest) {
        const updatePayload: UpdateGuestRequest = payload;
        const saved = await guestService.update(guest.id, updatePayload);
        onSaved(saved, "edit");
      } else {
        const saved = await guestService.create(payload);
        onSaved(saved, "create");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = pickFieldErrors(err.fieldErrors, ALLOWED_FIELD_KEYS);
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to save guest information right now. Please ensure the API Gateway is running."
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
      title={isEdit ? "Edit guest" : "Register guest"}
      description={
        isEdit
          ? `Update contact details and profile information for ${guest?.fullName ?? "this guest"}.`
          : "Add a new guest profile to the StayEase Reservation Service."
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
            form="guest-management-form"
            isLoading={isSubmitting}
          >
            {isEdit ? "Save changes" : "Register guest"}
          </Button>
        </>
      }
    >
      <form
        id="guest-management-form"
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="space-y-4"
      >
        {submitError ? (
          <ErrorMessage title="Unable to save guest" message={submitError} />
        ) : null}

        <Input
          label="Full name"
          required
          placeholder="Guest full name"
          value={fullName}
          error={errors.fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearFieldError("fullName");
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email address"
            type="email"
            required
            placeholder="guest@example.com"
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
            required
            placeholder="+251 911 223 344"
            value={phone}
            error={errors.phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
          />
        </div>

        <Input
          label="Address"
          placeholder="Street address, city, postal code (optional)"
          value={address}
          error={errors.address}
          onChange={(e) => {
            setAddress(e.target.value);
            clearFieldError("address");
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="ID / Passport number"
            placeholder="Optional"
            value={idDocumentNumber}
            error={errors.idDocumentNumber}
            onChange={(e) => {
              setIdDocumentNumber(e.target.value);
              clearFieldError("idDocumentNumber");
            }}
          />
          <Input
            label="Nationality"
            placeholder="Optional"
            value={nationality}
            error={errors.nationality}
            onChange={(e) => {
              setNationality(e.target.value);
              clearFieldError("nationality");
            }}
          />
        </div>

        <Textarea
          label="Notes"
          rows={3}
          placeholder="Preferences or arrival notes... (optional)"
          value={notes}
          error={errors.notes}
          onChange={(e) => {
            setNotes(e.target.value);
            clearFieldError("notes");
          }}
        />
      </form>
    </Modal>
  );
}
