"use client";

import { useState, type FormEvent } from "react";
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import { pickFieldErrors } from "@/lib/auth";
import { ROOM_CATEGORY_LABELS, ROOM_STATUS_LABELS } from "@/lib/constants";
import { ApiError, roomService } from "@/services";
import type {
  CreateRoomRequest,
  RoomCategory,
  RoomDto,
  RoomStatus,
  UpdateRoomRequest,
} from "@/types";

export interface RoomFormModalProps {
  open: boolean;
  room: RoomDto | null; // null = create mode
  onClose: () => void;
  onSaved: (savedRoom: RoomDto, mode: "create" | "edit") => void;
}

const CATEGORY_OPTIONS = [
  { label: ROOM_CATEGORY_LABELS.SINGLE, value: "SINGLE" },
  { label: ROOM_CATEGORY_LABELS.DOUBLE, value: "DOUBLE" },
  { label: ROOM_CATEGORY_LABELS.DELUXE, value: "DELUXE" },
  { label: ROOM_CATEGORY_LABELS.SUITE, value: "SUITE" },
] as const;

const STATUS_OPTIONS = [
  { label: ROOM_STATUS_LABELS.AVAILABLE, value: "AVAILABLE" },
  { label: ROOM_STATUS_LABELS.OCCUPIED, value: "OCCUPIED" },
  { label: ROOM_STATUS_LABELS.MAINTENANCE, value: "MAINTENANCE" },
] as const;

const ALLOWED_FIELD_KEYS = [
  "roomNumber",
  "name",
  "category",
  "status",
  "pricePerNight",
  "floor",
  "capacity",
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

  const [roomNumber, setRoomNumber] = useState(room?.roomNumber ?? "");
  const [name, setName] = useState(room?.name ?? "");
  const [category, setCategory] = useState<RoomCategory>(
    room?.category ?? "DELUXE"
  );
  const [status, setStatus] = useState<RoomStatus>(
    room?.status ?? "AVAILABLE"
  );
  const [pricePerNight, setPricePerNight] = useState(
    room ? String(room.pricePerNight) : ""
  );
  const [floor, setFloor] = useState(room ? String(room.floor) : "1");
  const [capacity, setCapacity] = useState(room ? String(room.capacity) : "2");
  const [sizeSqm, setSizeSqm] = useState(
    room?.sizeSqm !== undefined ? String(room.sizeSqm) : ""
  );
  const [description, setDescription] = useState(room?.description ?? "");
  const [amenitiesInput, setAmenitiesInput] = useState(
    room?.amenities.join(", ") ?? ""
  );
  const [imageUrlsInput, setImageUrlsInput] = useState(
    room?.imageUrls.join("\n") ?? ""
  );

  const [errors, setErrors] = useState<RoomFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: RoomFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): {
    formErrors: RoomFormErrors;
    parsedAmenities: string[];
    parsedImageUrls: string[];
  } => {
    const formErrors: RoomFormErrors = {};

    if (!roomNumber.trim()) {
      formErrors.roomNumber = "Room number is required.";
    }
    if (name.trim().length < 2) {
      formErrors.name = "Please provide a room name (at least 2 characters).";
    }

    const parsedPrice = Number(pricePerNight);
    if (!pricePerNight.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      formErrors.pricePerNight = "Enter a valid nightly rate greater than 0.";
    }

    const parsedFloor = Number(floor);
    if (!floor.trim() || !Number.isInteger(parsedFloor) || parsedFloor < 0) {
      formErrors.floor = "Floor must be a whole number (0 or higher).";
    }

    const parsedCapacity = Number(capacity);
    if (
      !capacity.trim() ||
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1
    ) {
      formErrors.capacity = "Capacity must be at least 1 guest.";
    }

    if (sizeSqm.trim()) {
      const parsedSize = Number(sizeSqm);
      if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
        formErrors.sizeSqm = "Area must be greater than 0 m².";
      }
    }

    if (description.trim().length < 10) {
      formErrors.description =
        "Description should be at least 10 characters.";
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

    return { formErrors, parsedAmenities, parsedImageUrls };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const { formErrors, parsedAmenities, parsedImageUrls } = validate();
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const basePayload: CreateRoomRequest = {
        roomNumber: roomNumber.trim(),
        name: name.trim(),
        category,
        pricePerNight: Number(pricePerNight),
        floor: Number(floor),
        capacity: Number(capacity),
        sizeSqm: sizeSqm.trim() ? Number(sizeSqm) : undefined,
        description: description.trim(),
        amenities: parsedAmenities,
        imageUrls: parsedImageUrls.length > 0 ? parsedImageUrls : undefined,
      };

      if (isEdit && room) {
        const updatePayload: UpdateRoomRequest = {
          ...basePayload,
          status,
        };
        const saved = await roomService.update(room.id, updatePayload);
        onSaved(saved, "edit");
      } else {
        const saved = await roomService.create(basePayload);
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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Room ${room?.roomNumber ?? ""}` : "Add a room"}
      description={
        isEdit
          ? "Update room specifications, nightly rate, amenities, or availability status."
          : "Register a new room with the StayEase Hotel Service."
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
            required
            placeholder="e.g. Garden Deluxe King"
            value={name}
            error={errors.name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError("name");
            }}
          />
        </div>

        <div className={`grid gap-4 ${isEdit ? "sm:grid-cols-2" : ""}`}>
          <Select
            label="Category"
            required
            value={category}
            options={CATEGORY_OPTIONS}
            error={errors.category}
            onChange={(e) => {
              setCategory(e.target.value as RoomCategory);
              clearFieldError("category");
            }}
          />
          {isEdit ? (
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
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Price per night"
            type="number"
            required
            min={0.01}
            step="0.01"
            placeholder="240"
            value={pricePerNight}
            error={errors.pricePerNight}
            onChange={(e) => {
              setPricePerNight(e.target.value);
              clearFieldError("pricePerNight");
            }}
          />
          <Input
            label="Floor"
            type="number"
            required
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
            label="Capacity (guests)"
            type="number"
            required
            min={1}
            step="1"
            value={capacity}
            error={errors.capacity}
            onChange={(e) => {
              setCapacity(e.target.value);
              clearFieldError("capacity");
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
          required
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
