"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { ImagePlus, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  RoomImage,
  Select,
  Textarea,
} from "@/components/ui";
import { getRoomFallbackImage } from "@/features/public/editorial";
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

const MAX_ROOM_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ROOM_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function extractUploadedImageId(url: string): string | null {
  const match = url.match(/\/api\/v1\/rooms\/images\/([0-9a-f-]{36})$/i);
  return match ? match[1] ?? null : null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
  const [imageUrls, setImageUrls] = useState<string[]>(room?.imageUrls ?? []);
  const [uploadedImageId, setUploadedImageId] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<{
    name: string;
    sizeBytes: number;
  } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [errors, setErrors] = useState<RoomFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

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
    return { formErrors, parsedAmenities, parsedImageUrls: imageUrls, parsedTypeId };
  };

  const handlePhotoFile = async (file: File | undefined | null) => {
    if (!file) return;
    clearFieldError("imageUrls");

    const normalizedType =
      file.type.toLowerCase() === "image/jpg"
        ? "image/jpeg"
        : file.type.toLowerCase();

    if (!ALLOWED_ROOM_IMAGE_TYPES.has(normalizedType)) {
      setErrors((prev) => ({
        ...prev,
        imageUrls: "Please select a JPEG, PNG, or WebP image file.",
      }));
      return;
    }

    if (file.size <= 0) {
      setErrors((prev) => ({
        ...prev,
        imageUrls: "The selected image file is empty.",
      }));
      return;
    }

    if (file.size > MAX_ROOM_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        imageUrls: "Image file size must not exceed 5 MB.",
      }));
      return;
    }

    const previousUploadedId = uploadedImageId;
    const previewUrl = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return previewUrl;
    });
    setSelectedFileMeta({ name: file.name, sizeBytes: file.size });
    setIsUploadingImage(true);
    setUploadProgress(0);

    try {
      const uploaded = await roomService.uploadImage(file, setUploadProgress);
      setUploadedImageId(uploaded.id);
      setImageUrls((prev) => [uploaded.url, ...prev.slice(1)]);

      if (previousUploadedId && previousUploadedId !== uploaded.id) {
        void roomService.deleteImage(previousUploadedId).catch(() => {});
      }
    } catch (err) {
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setSelectedFileMeta(null);
      setUploadProgress(0);
      setErrors((prev) => ({
        ...prev,
        imageUrls:
          err instanceof ApiError
            ? err.message
            : "Unable to upload room photo. Please try again.",
      }));
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    void handlePhotoFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (isUploadingImage || isSubmitting) return;
    const file = event.dataTransfer.files?.[0];
    void handlePhotoFile(file);
  };

  const handleRemovePhoto = () => {
    clearFieldError("imageUrls");
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    setSelectedFileMeta(null);
    setUploadProgress(0);

    const idToDelete =
      uploadedImageId ??
      (imageUrls[0] && !room?.imageUrls?.includes(imageUrls[0])
        ? extractUploadedImageId(imageUrls[0])
        : null);
    if (idToDelete) {
      void roomService.deleteImage(idToDelete).catch(() => {});
    }
    setUploadedImageId(null);
    setImageUrls((prev) => prev.slice(1));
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
      closeOnBackdrop={!isSubmitting && !isUploadingImage}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting || isUploadingImage}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="room-management-form"
            isLoading={isSubmitting}
            disabled={isUploadingImage}
          >
            {isUploadingImage
              ? "Uploading photo..."
              : isEdit
                ? "Save changes"
                : "Save room"}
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

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="room-photo-input"
              className="block text-xs font-medium text-foreground"
            >
              Room photo
            </label>
            <span className="text-[11px] text-muted">
              JPEG, PNG, or WebP &middot; Max 5 MB
            </span>
          </div>

          <input
            ref={fileInputRef}
            id="room-photo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileInputChange}
            disabled={isUploadingImage || isSubmitting}
            className="sr-only"
          />

          {localPreviewUrl || imageUrls[0] ? (
            <div className="overflow-hidden rounded-xl border border-border bg-background/60">
              <div className="relative aspect-[16/9] w-full bg-surface-muted">
                {localPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={localPreviewUrl}
                    alt={name || `Room ${roomNumber || "preview"}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <RoomImage
                    src={imageUrls[0]}
                    fallbackSrc={getRoomFallbackImage(room?.category ?? "DELUXE")}
                    alt={name || `Room ${roomNumber || "preview"}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 600px"
                    className="object-cover"
                  />
                )}

                {isUploadingImage ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-primary/70 px-6 text-white backdrop-blur-xs">
                    <p className="text-xs font-semibold tracking-wide uppercase">
                      Uploading photo... {uploadProgress}%
                    </p>
                    <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-white/25">
                      <div
                        className="h-full rounded-full bg-white transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-foreground">
                    {selectedFileMeta
                      ? selectedFileMeta.name
                      : "Saved room photograph"}
                  </p>
                  <p className="text-[11px] text-muted">
                    {selectedFileMeta
                      ? formatBytes(selectedFileMeta.sizeBytes)
                      : "Stored persistently in StayEase"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingImage || isSubmitting}
                    onClick={() => fileInputRef.current?.click()}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Replace
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isUploadingImage || isSubmitting}
                    onClick={handleRemovePhoto}
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-red-fg" aria-hidden="true" />}
                    className="text-status-red-fg hover:bg-status-red-bg"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                if (!isUploadingImage && !isSubmitting) {
                  fileInputRef.current?.click();
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !isUploadingImage && !isSubmitting) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isUploadingImage && !isSubmitting) {
                  setIsDragOver(true);
                }
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                isDragOver
                  ? "border-primary bg-sage/45"
                  : errors.imageUrls
                    ? "border-status-red-border bg-status-red-bg/30"
                    : "border-border bg-background/50 hover:border-primary/50 hover:bg-sage/20"
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sage text-primary">
                {isDragOver ? (
                  <UploadCloud className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  Click to upload a room photo or drag and drop
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  JPEG, PNG, or WebP up to 5 MB
                </p>
              </div>
            </div>
          )}

          {errors.imageUrls ? (
            <p className="text-xs font-medium text-status-red-fg" role="alert">
              {errors.imageUrls}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
