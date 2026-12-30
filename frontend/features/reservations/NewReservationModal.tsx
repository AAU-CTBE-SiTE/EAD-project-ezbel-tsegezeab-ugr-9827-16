"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import { GuestFormModal } from "@/features/guests/GuestFormModal";
import { useDebounce } from "@/hooks";
import { pickFieldErrors } from "@/lib/auth";
import { ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { calculateNights, formatCurrency } from "@/lib/utils";
import {
  getNextDayIso,
  getTodayIso,
  isNotPastDate,
  isValidDateRange,
} from "@/lib/validation";
import {
  ApiError,
  guestService,
  reservationService,
  roomService,
} from "@/services";
import type { GuestDto, ReservationDto, RoomDto } from "@/types";

export interface NewReservationModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (reservation: ReservationDto) => void;
}

const ALLOWED_FIELD_KEYS = [
  "guestId",
  "roomId",
  "checkInDate",
  "checkOutDate",
  "numberOfGuests",
  "specialRequests",
] as const;

type ReservationFieldKey = (typeof ALLOWED_FIELD_KEYS)[number];
type ReservationFormErrors = Partial<Record<ReservationFieldKey, string>>;

export function NewReservationModal({
  open,
  onClose,
  onCreated,
}: NewReservationModalProps) {
  const todayIso = getTodayIso();

  const [guestSearch, setGuestSearch] = useState("");
  const debouncedGuestSearch = useDebounce(guestSearch, 300);
  const [guests, setGuests] = useState<GuestDto[]>([]);
  const [guestsLoading, setGuestsLoading] = useState(true);
  const [guestsError, setGuestsError] = useState<string | null>(null);
  const [guestId, setGuestId] = useState("");
  const [registerGuestOpen, setRegisterGuestOpen] = useState(false);

  const [checkInDate, setCheckInDate] = useState(todayIso);
  const [checkOutDate, setCheckOutDate] = useState("");
  const [numberOfGuests, setNumberOfGuests] = useState("1");

  const [availableRooms, setAvailableRooms] = useState<RoomDto[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [roomId, setRoomId] = useState("");

  const [specialRequests, setSpecialRequests] = useState("");
  const [errors, setErrors] = useState<ReservationFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasValidRange = isValidDateRange(checkInDate, checkOutDate);
  const nights = hasValidRange ? calculateNights(checkInDate, checkOutDate) : 0;

  // Load guests from GET /api/v1/guests
  useEffect(() => {
    if (!open) return;
    let ignore = false;

    guestService
      .list({
        page: 0,
        size: 30,
        search: debouncedGuestSearch.trim() || undefined,
      })
      .then((response) => {
        if (ignore) return;
        setGuests(response.content);
        setGuestsError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setGuests([]);
        if (err instanceof ApiError) {
          setGuestsError(err.message);
        } else {
          setGuestsError(
            "Unable to load guests from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setGuestsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [open, debouncedGuestSearch]);

  // Load available rooms from GET /api/v1/rooms using backend availability filters
  useEffect(() => {
    if (!open) return;
    let ignore = false;
    const parsedCapacity = Number(numberOfGuests);

    const roomsPromise = roomService.list({
      page: 0,
      size: 50,
      status: "AVAILABLE",
      capacity:
        Number.isFinite(parsedCapacity) && parsedCapacity > 0
          ? parsedCapacity
          : undefined,
    });
    const unavailablePromise = hasValidRange
      ? reservationService
          .getUnavailableRoomIds(checkInDate, checkOutDate)
          .catch(() => [] as number[])
      : Promise.resolve([] as number[]);

    Promise.all([roomsPromise, unavailablePromise])
      .then(([response, unavailableIds]) => {
        if (ignore) return;
        const blocked = new Set(unavailableIds.map((id) => String(id)));
        const filtered = response.content.filter(
          (room) => !blocked.has(String(room.id))
        );
        setAvailableRooms(filtered);
        setRoomId((prev) =>
          prev && !filtered.some((room) => String(room.id) === prev) ? "" : prev
        );
        setRoomsError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setAvailableRooms([]);
        if (err instanceof ApiError) {
          setRoomsError(err.message);
        } else {
          setRoomsError(
            "Unable to check room availability from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setRoomsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [open, checkInDate, checkOutDate, hasValidRange, numberOfGuests]);

  const selectedRoom =
    availableRooms.find((room) => String(room.id) === roomId) ?? null;

  const clearFieldError = (field: ReservationFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): ReservationFormErrors => {
    const next: ReservationFormErrors = {};

    if (!guestId) {
      next.guestId = "Please select a guest for this reservation.";
    }
    if (!checkInDate) {
      next.checkInDate = "Check-in date is required.";
    } else if (!isNotPastDate(checkInDate)) {
      next.checkInDate = "Check-in date cannot be in the past.";
    }
    if (!checkOutDate) {
      next.checkOutDate = "Check-out date is required.";
    } else if (!isValidDateRange(checkInDate, checkOutDate)) {
      next.checkOutDate = "Check-out date must be after check-in date.";
    }

    const parsedGuests = Number(numberOfGuests);
    if (
      !numberOfGuests.trim() ||
      !Number.isInteger(parsedGuests) ||
      parsedGuests < 1
    ) {
      next.numberOfGuests = "Enter at least 1 guest.";
    } else if (selectedRoom && parsedGuests > selectedRoom.capacity) {
      next.numberOfGuests = `Room ${selectedRoom.roomNumber} supports up to ${selectedRoom.capacity} ${
        selectedRoom.capacity === 1 ? "guest" : "guests"
      }.`;
    }

    if (!roomId) {
      next.roomId = "Please select an available room.";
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
      const created = await reservationService.create({
        guestId,
        roomId,
        checkInDate,
        checkOutDate,
        numberOfGuests: Number(numberOfGuests),
        specialRequests: specialRequests.trim() || undefined,
      });
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped = pickFieldErrors(err.fieldErrors, ALLOWED_FIELD_KEYS);
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to create reservation. Please verify availability and ensure the API Gateway is running."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const guestOptions = guests.map((guest) => ({
    label: `${guest.fullName} — ${guest.email}`,
    value: guest.id,
  }));

  const roomOptions = availableRooms.map((room) => ({
    label: `Room ${room.roomNumber} · ${ROOM_CATEGORY_LABELS[room.category]} (${formatCurrency(
      room.pricePerNight,
      room.currency
    )}/night, up to ${room.capacity})`,
    value: String(room.id),
  }));

  const handleGuestCreated = (createdGuest: GuestDto) => {
    setRegisterGuestOpen(false);
    setGuestsError(null);
    setGuests((prev) =>
      prev.some((g) => g.id === createdGuest.id) ? prev : [createdGuest, ...prev]
    );
    setGuestId(createdGuest.id);
    clearFieldError("guestId");
  };

  return (
    <>
    <Modal
      open={open}
      onClose={onClose}
      title="New reservation"
      description="Create a booking using registered guests and live room availability."
      size="md"
      closeOnBackdrop={!isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="new-reservation-form"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Create reservation
          </Button>
        </>
      }
    >
      <form
        id="new-reservation-form"
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="space-y-4"
      >
        {submitError ? (
          <ErrorMessage
            title="Unable to create reservation"
            message={submitError}
          />
        ) : null}

        {/* Guest lookup + select */}
        <div className="space-y-2.5">
          <div className="flex items-end gap-2">
            <Input
              label="Search guest"
              placeholder="Filter guests by name or email..."
              value={guestSearch}
              leftIcon={<Search className="h-4 w-4" />}
              onChange={(e) => {
                setGuestSearch(e.target.value);
                setGuestsLoading(true);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setRegisterGuestOpen(true)}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              className="shrink-0"
            >
              New guest
            </Button>
          </div>

          {guestsError ? (
            <ErrorMessage title="Guest lookup failed" message={guestsError} />
          ) : (
            <Select
              label="Guest"
              required
              value={guestId}
              disabled={guestsLoading}
              placeholder={
                guestsLoading
                  ? "Loading guests..."
                  : guests.length === 0
                    ? "No registered guests found"
                    : "Select a guest"
              }
              options={guestOptions}
              error={errors.guestId}
              hint={
                !guestsLoading && guests.length === 0
                  ? "No guests found. Use New guest above to register a guest profile first."
                  : undefined
              }
              onChange={(e) => {
                setGuestId(e.target.value);
                clearFieldError("guestId");
              }}
            />
          )}
        </div>

        {/* Dates & Guest Count */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Check-in"
            type="date"
            required
            min={todayIso}
            value={checkInDate}
            error={errors.checkInDate}
            onChange={(e) => {
              const nextCheckIn = e.target.value;
              setCheckInDate(nextCheckIn);
              if (checkOutDate && nextCheckIn && checkOutDate <= nextCheckIn) {
                setCheckOutDate("");
              }
              setRoomsLoading(true);
              clearFieldError("checkInDate");
              clearFieldError("checkOutDate");
            }}
          />
          <Input
            label="Check-out"
            type="date"
            required
            min={getNextDayIso(checkInDate || todayIso)}
            value={checkOutDate}
            error={errors.checkOutDate}
            onChange={(e) => {
              setCheckOutDate(e.target.value);
              setRoomsLoading(true);
              clearFieldError("checkOutDate");
            }}
          />
          <Input
            label="Guests"
            type="number"
            required
            min={1}
            max={selectedRoom?.capacity}
            value={numberOfGuests}
            error={errors.numberOfGuests}
            onChange={(e) => {
              setNumberOfGuests(e.target.value);
              setRoomsLoading(true);
              clearFieldError("numberOfGuests");
            }}
          />
        </div>

        {/* Available Room Select */}
        {roomsError ? (
          <ErrorMessage title="Availability check failed" message={roomsError} />
        ) : (
          <Select
            label="Available room"
            required
            value={roomId}
            disabled={roomsLoading}
            placeholder={
              roomsLoading
                ? "Checking room availability..."
                : availableRooms.length === 0
                  ? "No rooms available for selected criteria"
                  : "Select an available room"
            }
            options={roomOptions}
            error={errors.roomId}
            hint={
              selectedRoom
                ? `${ROOM_CATEGORY_LABELS[selectedRoom.category]} · ${formatCurrency(
                    selectedRoom.pricePerNight,
                    selectedRoom.currency
                  )} / night · Max ${selectedRoom.capacity} ${
                    selectedRoom.capacity === 1 ? "guest" : "guests"
                  }`
                : "Availability and overlap rules are strictly verified by the backend on submit."
            }
            onChange={(e) => {
              setRoomId(e.target.value);
              clearFieldError("roomId");
              clearFieldError("numberOfGuests");
            }}
          />
        )}

        {/* Special Requests */}
        <Textarea
          label="Special requests"
          rows={2}
          placeholder="Early arrival, bedding preference, quiet wing... (optional)"
          value={specialRequests}
          error={errors.specialRequests}
          onChange={(e) => {
            setSpecialRequests(e.target.value);
            clearFieldError("specialRequests");
          }}
        />

        {/* Sage Estimated Total Banner (matching newreservation.png) */}
        <div className="flex items-center justify-between gap-4 rounded-lg bg-sage px-4 py-4">
          <div>
            <p className="text-xs font-medium text-primary">
              {selectedRoom && nights > 0
                ? `Estimated stay (${nights} ${nights === 1 ? "night" : "nights"})`
                : "Estimated stay"}
            </p>
            <p className="mt-0.5 text-[11px] text-primary/75">
              Final total is calculated and confirmed by the Reservation Service.
            </p>
          </div>
          <p className="font-sans text-2xl font-semibold text-primary tabular-nums">
            {selectedRoom && nights > 0
              ? formatCurrency(
                  nights * selectedRoom.pricePerNight,
                  selectedRoom.currency
                )
              : "—"}
          </p>
        </div>
      </form>
    </Modal>

    {registerGuestOpen ? (
      <GuestFormModal
        open={registerGuestOpen}
        guest={null}
        onClose={() => setRegisterGuestOpen(false)}
        onSaved={(savedGuest) => handleGuestCreated(savedGuest)}
      />
    ) : null}
    </>
  );
}
