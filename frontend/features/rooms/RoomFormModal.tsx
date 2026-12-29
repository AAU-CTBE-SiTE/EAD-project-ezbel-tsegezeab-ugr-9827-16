"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import { pickFieldErrors } from "@/lib/auth";
import { ROOM_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { ApiError, roomService, roomTypeService } from "@/services";
import type {
  CreateRoomRequest,
  RoomDto,
  RoomStatus,
  RoomTypeDto,
  UpdateRoomRequest,
} from "@/types";

export interface RoomFormModalProps {
  open: boolean;
  room: RoomDto | null; // null = create mode
  onClose: () => void;
  onSaved: (savedRoom: RoomDto, mode: "create" | "edit") => void;
}

const STATUS_OPTIONS = [
  { label: ROOM_STATUS_LABELS.AVAILABLE, value: "AVAILABLE" },
  { label: ROOM_STATUS_LABELS.OCCUPIED, value: "OCCUPIED" },
  { label: ROOM_STATUS_LABELS.MAINTENANCE, value: "MAINTENANCE" },
  { label: ROOM_STATUS_LABELS.INACTIVE, value: "INACTIVE" },
] as const;

const ALLOWED_FIELD_KEYS = [
  "roomNumber",
  "name",
  "roomTypeId",
  "status",
  "floor",
  "sizeSqm",
  "description",
  "amenities",
  "imageUrls",
] as const;

type RoomFieldKey = (typeof ALLOWED_FIELD_KEYS)[number];
type RoomFormErrors = Partial<Record<RoomFieldKey, string>>;

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function RoomFormModal({
  open,
  room,
  onClose,
  onSaved,
}: RoomFormModalProps) {
  const isEdit = Boolean(room);

  const [roomTypes, setRoomTypes] = useState<RoomTypeDto[]>([]);
  const [typesLoading, setTypesLoading] = useState(true);
  const [typesError, setTypesError] = useState<string | null>(null);

  const [roomNumber, setRoomNumber] = useState(room?.roomNumber ?? "");
  const [name, setName] = useState(room?.name ?? "");
  const [roomTypeId, setRoomTypeId] = useState(
    room?.roomTypeId !== undefined ? String(room.roomTypeId) : ""
  );
  const [status, setStatus] = useState<RoomStatus>(room?.status ?? "AVAILABLE");
  const [floor, setFloor] = useState(room ? String(room.floor ?? 1) : "1");
  const [sizeSqm, setSizeSqm] = useState(
    room?.sizeSqm !== undefined && room.sizeSqm !== null ? String(room.sizeSqm) : ""
  );
  const [description, setDescription] = useState(room?.description ?? "");
  const [amenitiesInput, setAmenitiesInput] = useState(
    room?.amenities?.join(", ") ?? ""
  );
  const [imageUrlsInput, setImageUrlsInput] = useState(
    room?.imageUrls?.join("\n") ?? ""
  );

  const [errors, setErrors] = useState<RoomFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let ignore = false;

    roomTypeService
      .list()
      .then((list) => {
        if (ignore) return;
        setRoomTypes(list);
        setTypesError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setTypesError(
          err instanceof ApiError ? err.message : "Unable to load room types."
        );
      })
      .finally(() => {
        if (ignore) return;
        setTypesLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [open]);

  const clearFieldError = (field: RoomFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const selectedType = roomTypes.find((t) => String(t.id) === roomTypeId) ?? null;

  const validate = () => {
    const formErrors: RoomFormErrors = {};
    if (!roomNumber.trim()) {
      formErrors.roomNumber = "Room number is required.";
    }
    const parsedTypeId = Number(roomTypeId);
    if (!roomTypeId || !Number.isInteger(parsedTypeId) || parsedTypeId <= 0) {
      formErrors.roomTypeId = "Please select a room type.";
    }
    if (floor.trim()) {
      const parsedFloor = Number(floor);
      if (!Number.isInteger(parsedFloor) || parsedFloor < 0) {
        formErrors.floor = "Floor must be a whole number (0 or higher).";
      }
    }
    if (sizeSqm.trim()) {
      const parsedSize = Number(sizeSqm);
      if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
        formErrors.sizeSqm = "Area must be greater than 0 m².";
      }
    }
    const parsedAmenities = amenitiesInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const parsedImageUrls = imageUrlsInput
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
    const invalidUrl = parsedImageUrls.find((url) => !isSafeImageUrl(url));
    if (invalidUrl) {
      formErrors.imageUrls =
        "Image URLs must start with https://, http://, or a relative / path.";
    }
    return { formErrors, parsedAmenities, parsedImageUrls, parsedTypeId };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const { formErrors, parsedAmenities, parsedImageUrls, parsedTypeId } = validate();
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const payload: CreateRoomRequest = {
        roomNumber: roomNumber.trim(),
        name: name.trim() || undefined,
        roomTypeId: parsedTypeId,
        floor: floor.trim() ? Number(floor) : undefined,
        sizeSqm: sizeSqm.trim() ? Number(sizeSqm) : undefined,
        description: description.trim() || undefined,
        status,
        amenities: parsedAmenities,
        imageUrls: parsedImageUrls,
      };

      if (isEdit && room) {
        const updatePayload: UpdateRoomRequest = payload;
        const saved = await roomService.update(room.id, updatePayload);
        onSaved(saved, "edit");
      } else {
        const saved = await roomService.create(payload);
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
          "Unable to save the room right now. Please ensure the Hotel Service is reachable through the API Gateway."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const typeOptions = roomTypes.map((rt) => ({
    label: `${rt.name} (${formatCurrency(rt.basePrice)}/night · ${rt.maxOccupancy} ${
      rt.maxOccupancy === 1 ? "guest" : "guests"
    })`,
    value: String(rt.id),
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Room ${room?.roomNumber ?? ""}` : "Add a room"}
      description={
        isEdit
          ? "Update room specifications, room type, amenities, or status."
          : "Register a new room linked to a room type in the Hotel Service."
      }
      size="lg"
      closeOnBackdrop={!isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="room-management-form"
            isLoading={isSubmitting}
          >
            {isEdit ? "Save changes" : "Save room"}
          </Button>
        </>
      }
    >
      <form
        id="room-management-form"
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="space-y-4"
      >
        {submitError ? (
          <ErrorMessage title="Unable to save room" message={submitError} />
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Room number"
            required
            placeholder="e.g. 204"
            value={roomNumber}
            error={errors.roomNumber}
            onChange={(e) => {
              setRoomNumber(e.target.value);
              clearFieldError("roomNumber");
            }}
          />
          <Input
            label="Room name"
            placeholder="e.g. Garden Deluxe King (optional)"
            value={name}
            error={errors.name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError("name");
            }}
          />
        </div>

        {typesError ? (
          <ErrorMessage title="Room types unavailable" message={typesError} />
        ) : (
          <Select
            label="Room type / category"
            required
            value={roomTypeId}
            disabled={typesLoading}
            placeholder={
              typesLoading
                ? "Loading room types..."
                : roomTypes.length === 0
                  ? "No room types exist yet"
                  : "Select a room type"
            }
            options={typeOptions}
            error={errors.roomTypeId}
            hint={
              selectedType
                ? `Base price: ${formatCurrency(selectedType.basePrice)}/night · Max occupancy: ${selectedType.maxOccupancy}`
                : "Pricing and guest capacity are inherited from the selected room type."
            }
            onChange={(e) => {
              setRoomTypeId(e.target.value);
              clearFieldError("roomTypeId");
            }}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            required
            value={status}
            options={STATUS_OPTIONS}
            error={errors.status}
            onChange={(e) => {
              setStatus(e.target.value as RoomStatus);
              clearFieldError("status");
            }}
          />
          <Input
            label="Floor"
            type="number"
            min={0}
            step="1"
            value={floor}
            error={errors.floor}
            onChange={(e) => {
              setFloor(e.target.value);
              clearFieldError("floor");
            }}
          />
          <Input
            label="Area (m²)"
            type="number"
            min={1}
            step="1"
            placeholder="Optional"
            value={sizeSqm}
            error={errors.sizeSqm}
            onChange={(e) => {
              setSizeSqm(e.target.value);
              clearFieldError("sizeSqm");
            }}
          />
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Describe room layout, natural light, bedding, and view..."
          value={description}
          error={errors.description}
          onChange={(e) => {
            setDescription(e.target.value);
            clearFieldError("description");
          }}
        />

        <Input
          label="Amenities"
          placeholder="Wi-Fi, Air conditioning, Espresso bar, Balcony"
          hint="Separate amenities with commas."
          value={amenitiesInput}
          error={errors.amenities}
          onChange={(e) => {
            setAmenitiesInput(e.target.value);
            clearFieldError("amenities");
          }}
        />

        <Textarea
          label="Image URLs"
          rows={2}
          placeholder="One URL per line (optional)"
          hint="Supports https://, http://, or relative / paths."
          value={imageUrlsInput}
          error={errors.imageUrls}
          onChange={(e) => {
            setImageUrlsInput(e.target.value);
            clearFieldError("imageUrls");
          }}
        />
      </form>
    </Modal>
  );
}
