"use client";

import { useState } from "react";
import { Button, Modal, Textarea } from "@/components/ui";
import type { ReservationDto } from "@/types";

export interface CancelReservationDialogProps {
  open: boolean;
  reservation: ReservationDto | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
}

export function CancelReservationDialog({
  open,
  reservation,
  isLoading,
  onClose,
  onConfirm,
}: CancelReservationDialogProps) {
  const [reason, setReason] = useState("");

  if (!reservation) return null;

  const handleClose = () => {
    setReason("");
    onClose();
  };

  const handleConfirm = () => {
    onConfirm(reason.trim() || undefined);
    setReason("");
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={`Cancel ${reservation.reservationCode}?`}
      description={`Guest: ${reservation.guestName} · Room ${reservation.roomNumber}`}
      size="sm"
      closeOnBackdrop={!isLoading}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={isLoading}>
            Keep reservation
          </Button>
          <Button
            variant="danger"
            isLoading={isLoading}
            onClick={handleConfirm}
          >
            Cancel reservation
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-muted">
          Cancelling will transition this reservation to{" "}
          <strong className="text-foreground">CANCELLED</strong>. The backend
          enforces whether cancellation is permitted under hotel rules.
        </p>
        <Textarea
          label="Cancellation reason"
          rows={3}
          placeholder="Optional note for hotel records..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  );
}
