"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  Check,
  CheckCircle2,
  Layers,
  Maximize2,
  Users,
} from "lucide-react";
import {
  Button,
  ErrorMessage,
  Input,
  LoadingState,
  RoomImage,
  RoomStatusBadge,
  Textarea,
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { APP_ROUTES, ROOM_CATEGORY_LABELS } from "@/lib/constants";
import { calculateNights, formatCurrency } from "@/lib/utils";
import {
  getNextDayIso,
  getTodayIso,
  isNotPastDate,
  isValidDateRange,
} from "@/lib/validation";
import { ApiError, reservationService, roomService } from "@/services";
import type { ReservationDto, RoomDto } from "@/types";
import { getRoomFallbackImage } from "./editorial";

export interface RoomDetailViewProps {
  roomId: string;
}

export function RoomDetailView({ roomId }: RoomDetailViewProps) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const todayIso = getTodayIso();

  const [room, setRoom] = useState<RoomDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [checkInDate, setCheckInDate] = useState(todayIso);
  const [checkOutDate, setCheckOutDate] = useState("");
  const [guests, setGuests] = useState("1");
  const [specialRequests, setSpecialRequests] = useState("");

  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [createdReservation, setCreatedReservation] =
    useState<ReservationDto | null>(null);

  useEffect(() => {
    let ignore = false;

    roomService
      .getById(roomId)
      .then((response) => {
        if (ignore) return;
        setRoom(response);
        setError(null);
        setActiveImageIndex(0);
      })
      .catch((err) => {
        if (ignore) return;
        setRoom(null);
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Unable to load room details from the StayEase API Gateway.");
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [roomId, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="py-20">
        <LoadingState message="Loading room details..." size="lg" />
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="space-y-6 py-8">
        <Link
          href={APP_ROUTES.rooms}
          className="inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Our Rooms</span>
        </Link>
        <ErrorMessage
          title="Room details unavailable"
          message={
            error ??
            "The requested room could not be found. It may have been removed or is temporarily unavailable."
          }
          onRetry={handleRetry}
        />
      </div>
    );
  }

  const galleryImages =
    room.imageUrls.length > 0
      ? room.imageUrls
      : [getRoomFallbackImage(room.category)];

  const activeImage = galleryImages[activeImageIndex] ?? galleryImages[0]!;
  const hasValidRange = isValidDateRange(checkInDate, checkOutDate);
  const nights = hasValidRange ? calculateNights(checkInDate, checkOutDate) : 0;
  const dateRangeInvalid =
    Boolean(checkInDate) && Boolean(checkOutDate) && !hasValidRange;

  const isCustomer = isAuthenticated && user?.role === "CUSTOMER";
  const isStaff =
    isAuthenticated &&
    (user?.role === "ADMIN" || user?.role === "RECEPTIONIST");

  const loginBookingUrl = `${APP_ROUTES.login}?next=${encodeURIComponent(
    `${APP_ROUTES.rooms}/${room.id}`
  )}`;

  const handleBookRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBookingError(null);

    if (!checkInDate || !isNotPastDate(checkInDate)) {
      setBookingError("Please choose a check-in date today or later.");
      return;
    }
    if (!hasValidRange) {
      setBookingError("Check-out date must be after your check-in date.");
      return;
    }
    const parsedGuests = Number(guests);
    if (
      !Number.isInteger(parsedGuests) ||
      parsedGuests < 1 ||
      parsedGuests > room.capacity
    ) {
      setBookingError(
        `Please enter between 1 and ${room.capacity} ${
          room.capacity === 1 ? "guest" : "guests"
        }.`
      );
      return;
    }

    setBookingSubmitting(true);
    try {
      const created = await reservationService.create({
        roomId: String(room.id),
        checkInDate,
        checkOutDate,
        numberOfGuests: parsedGuests,
        specialRequests: specialRequests.trim() || undefined,
      });
      setCreatedReservation(created);
    } catch (err) {
      if (err instanceof ApiError) {
        setBookingError(err.message);
      } else {
        setBookingError(
          "Unable to complete your reservation right now. Please try again."
        );
      }
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="space-y-10">
      <Link
        href={APP_ROUTES.rooms}
        className="inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Our Rooms</span>
      </Link>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Photography + Details */}
        <div className="space-y-8 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            <div className="relative aspect-[16/10] w-full bg-surface-muted">
              <RoomImage
                src={activeImage}
                fallbackSrc={getRoomFallbackImage(room.category)}
                alt={room.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
              />
            </div>

            {galleryImages.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto border-t border-border/70 p-4">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View image ${idx + 1} of ${room.name}`}
                    className={`relative h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition-colors ${
                      idx === activeImageIndex
                        ? "border-primary"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <RoomImage
                      src={imgUrl}
                      fallbackSrc={getRoomFallbackImage(room.category)}
                      alt={`${room.name} view ${idx + 1}`}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <RoomStatusBadge status={room.status} />
              <span className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
                {ROOM_CATEGORY_LABELS[room.category]} &middot; Room{" "}
                {room.roomNumber}
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-normal tracking-tight text-primary sm:text-4xl">
              {room.name}
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-[15px]">
              {room.description}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-4 border-y border-border/80 py-6 sm:grid-cols-4">
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  Floor
                </span>
                <span className="text-sm font-medium text-foreground">
                  Floor {room.floor}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Capacity
                </span>
                <span className="text-sm font-medium text-foreground">
                  Up to {room.capacity}{" "}
                  {room.capacity === 1 ? "guest" : "guests"}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                  Category
                </span>
                <span className="text-sm font-medium text-foreground">
                  {ROOM_CATEGORY_LABELS[room.category]}
                </span>
              </div>
              {room.sizeSqm ? (
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Area
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {room.sizeSqm} m&sup2;
                  </span>
                </div>
              ) : null}
            </div>

            {room.amenities.length > 0 ? (
              <div className="mt-7">
                <h2 className="font-display text-xl font-normal text-primary">
                  Room Amenities
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {room.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2.5 text-sm text-foreground"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage text-primary">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right: Stay Summary & Reservation Booking Flow */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 rounded-xl border border-border bg-surface p-6 shadow-card sm:p-7">
            <div className="flex items-baseline justify-between border-b border-border/80 pb-5">
              <div>
                <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
                  Nightly rate
                </p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-normal text-primary">
                    {formatCurrency(room.pricePerNight, room.currency)}
                  </span>
                  <span className="text-xs text-muted">/ night</span>
                </div>
              </div>
              <RoomStatusBadge status={room.status} />
            </div>

            {createdReservation ? (
              <div className="mt-6 space-y-5">
                <div
                  role="status"
                  className="rounded-lg border border-status-green-border bg-status-green-bg p-4 text-status-green-fg"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold">
                        Reservation submitted
                      </p>
                      <p className="mt-1 text-xs leading-relaxed opacity-95">
                        Confirmation code:{" "}
                        <strong>{createdReservation.reservationCode}</strong>{" "}
                        &middot; Total:{" "}
                        <strong>
                          {formatCurrency(
                            createdReservation.totalAmount,
                            createdReservation.currency
                          )}
                        </strong>
                      </p>
                    </div>
                  </div>
                </div>
                <Link
                  href={APP_ROUTES.customerReservations}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  <span>View My Reservations</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleBookRoom(e)}
                noValidate
                className="mt-6 space-y-4"
              >
                {bookingError ? (
                  <ErrorMessage
                    title="Unable to reserve room"
                    message={bookingError}
                  />
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Check-in"
                    type="date"
                    min={todayIso}
                    value={checkInDate}
                    onChange={(e) => {
                      const nextCheckIn = e.target.value;
                      setCheckInDate(nextCheckIn);
                      if (checkOutDate && nextCheckIn && checkOutDate <= nextCheckIn) {
                        setCheckOutDate("");
                      }
                      setBookingError(null);
                    }}
                  />
                  <Input
                    label="Check-out"
                    type="date"
                    value={checkOutDate}
                    min={getNextDayIso(checkInDate || todayIso)}
                    error={
                      dateRangeInvalid
                        ? "Must be after check-in."
                        : undefined
                    }
                    onChange={(e) => {
                      setCheckOutDate(e.target.value);
                      setBookingError(null);
                    }}
                  />
                </div>

                <Input
                  label="Guests"
                  type="number"
                  min={1}
                  max={room.capacity}
                  value={guests}
                  onChange={(e) => {
                    setGuests(e.target.value);
                    setBookingError(null);
                  }}
                  hint={`Maximum capacity: ${room.capacity} ${
                    room.capacity === 1 ? "guest" : "guests"
                  }.`}
                />

                {isCustomer ? (
                  <Textarea
                    label="Special requests"
                    rows={2}
                    placeholder="Early arrival, pillow preference... (optional)"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                  />
                ) : null}

                {hasValidRange && nights > 0 ? (
                  <div className="flex items-center justify-between rounded-lg bg-sage px-4 py-4">
                    <div>
                      <p className="text-xs font-medium text-primary">
                        Estimated stay ({nights}{" "}
                        {nights === 1 ? "night" : "nights"})
                      </p>
                      <p className="mt-0.5 text-[11px] text-primary/75">
                        Final total is confirmed by the reservation service.
                      </p>
                    </div>
                    <span className="font-display text-2xl font-normal text-primary">
                      {formatCurrency(nights * room.pricePerNight, room.currency)}
                    </span>
                  </div>
                ) : null}

                {room.status !== "AVAILABLE" ? (
                  <div className="rounded-md border border-border bg-surface-muted px-4 py-3 text-center text-xs text-muted">
                    This room is currently marked as{" "}
                    <strong className="text-foreground">
                      {room.status.toLowerCase()}
                    </strong>
                    . Check another room or different dates.
                  </div>
                ) : authLoading ? (
                  <Button size="lg" disabled isLoading className="w-full">
                    Checking session...
                  </Button>
                ) : isCustomer ? (
                  <Button
                    type="submit"
                    size="lg"
                    isLoading={bookingSubmitting}
                    rightIcon={
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    }
                    className="w-full"
                  >
                    Reserve this room
                  </Button>
                ) : isStaff ? (
                  <Link
                    href={APP_ROUTES.dashboardReservations}
                    className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-[4px] bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                  >
                    <span>Manage in Reservations</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    href={loginBookingUrl}
                    className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-[4px] bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                  >
                    <span>Sign in to Reserve</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}

                {!isAuthenticated ? (
                  <p className="text-center text-xs text-muted">
                    New guest?{" "}
                    <Link
                      href={APP_ROUTES.register}
                      className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
                    >
                      Create an account
                    </Link>{" "}
                    to make and manage reservations.
                  </p>
                ) : null}
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
