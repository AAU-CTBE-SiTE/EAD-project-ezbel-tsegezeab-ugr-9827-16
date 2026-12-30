"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BedDouble, RotateCcw, Search } from "lucide-react";
import {
  Button,
  EmptyState,
  ErrorMessage,
  Input,
  Pagination,
  Select,
  SkeletonBlock,
} from "@/components/ui";
import { useDebounce } from "@/hooks";
import { ROOM_CATEGORY_LABELS } from "@/lib/constants";
import {
  getNextDayIso,
  getTodayIso,
  isValidDateRange,
} from "@/lib/validation";
import { ApiError, reservationService, roomService } from "@/services";
import type { PageResponse, RoomCategory, RoomDto, RoomStatus } from "@/types";
import { PublicRoomCard } from "./RoomCard";

const CATEGORY_OPTIONS = [
  { label: "All categories", value: "" },
  { label: ROOM_CATEGORY_LABELS.SINGLE, value: "SINGLE" },
  { label: ROOM_CATEGORY_LABELS.DOUBLE, value: "DOUBLE" },
  { label: ROOM_CATEGORY_LABELS.DELUXE, value: "DELUXE" },
  { label: ROOM_CATEGORY_LABELS.SUITE, value: "SUITE" },
] as const;

const CAPACITY_OPTIONS = [
  { label: "Any guests", value: "" },
  { label: "1+ guest", value: "1" },
  { label: "2+ guests", value: "2" },
  { label: "3+ guests", value: "3" },
  { label: "4+ guests", value: "4" },
] as const;

const AVAILABILITY_OPTIONS = [
  { label: "Available only", value: "AVAILABLE" },
  { label: "All rooms", value: "" },
] as const;

const PAGE_SIZE = 9;

function parseInitialCategory(value: string | null): RoomCategory | "" {
  if (
    value === "SINGLE" ||
    value === "DOUBLE" ||
    value === "DELUXE" ||
    value === "SUITE"
  ) {
    return value;
  }
  return "";
}

export function RoomsExplorer() {
  const searchParams = useSearchParams();
  const initialCategory = parseInitialCategory(searchParams.get("category"));
  const todayIso = getTodayIso();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<RoomCategory | "">(initialCategory);
  const [status, setStatus] = useState<RoomStatus | "">("AVAILABLE");
  const [capacity, setCapacity] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [page, setPage] = useState(0);

  const debouncedSearch = useDebounce(search, 350);
  const debouncedMaxPrice = useDebounce(maxPrice, 350);

  const [data, setData] = useState<PageResponse<RoomDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const dateRangeInvalid =
    Boolean(checkInDate) &&
    Boolean(checkOutDate) &&
    !isValidDateRange(checkInDate, checkOutDate);

  useEffect(() => {
    if (dateRangeInvalid) {
      return;
    }

    let ignore = false;
    const parsedPrice = Number(debouncedMaxPrice);
    const parsedCapacity = Number(capacity);

    const hasDateRange = Boolean(checkInDate) && Boolean(checkOutDate) && !dateRangeInvalid;
    const roomsPromise = roomService.list({
      page,
      size: PAGE_SIZE,
      search: debouncedSearch.trim() || undefined,
      category: category || undefined,
      status: status || undefined,
      capacity:
        Number.isFinite(parsedCapacity) && parsedCapacity > 0
          ? parsedCapacity
          : undefined,
      maxPrice:
        debouncedMaxPrice.trim() !== "" &&
        Number.isFinite(parsedPrice) &&
        parsedPrice > 0
          ? parsedPrice
          : undefined,
    });
    const unavailablePromise = hasDateRange
      ? reservationService
          .getUnavailableRoomIds(checkInDate, checkOutDate)
          .catch(() => [] as number[])
      : Promise.resolve([] as number[]);

    Promise.all([roomsPromise, unavailablePromise])
      .then(([response, unavailableIds]) => {
        if (ignore) return;
        if (unavailableIds.length > 0) {
          const blocked = new Set(unavailableIds.map((id) => String(id)));
          const filtered = response.content.filter(
            (room) => !blocked.has(String(room.id))
          );
          setData({
            ...response,
            content: filtered,
            totalElements: Math.max(0, response.totalElements - (response.content.length - filtered.length)),
          });
        } else {
          setData(response);
        }
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setData(null);
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Unable to load available rooms from the StayEase API Gateway.");
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [
    page,
    debouncedSearch,
    category,
    status,
    capacity,
    debouncedMaxPrice,
    checkInDate,
    checkOutDate,
    dateRangeInvalid,
    reloadKey,
  ]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setCategory("");
    setStatus("AVAILABLE");
    setCapacity("");
    setMaxPrice("");
    setCheckInDate("");
    setCheckOutDate("");
    setPage(0);
    setError(null);
    setLoading(true);
    setReloadKey((prev) => prev + 1);
  };

  const rooms = data?.content ?? [];

  return (
    <div className="space-y-8">
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Search rooms"
            placeholder="Name, room number, or view..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(parseInitialCategory(e.target.value));
              setPage(0);
            }}
            options={CATEGORY_OPTIONS}
          />
          <Select
            label="Guests"
            value={capacity}
            onChange={(e) => {
              setCapacity(e.target.value);
              setPage(0);
            }}
            options={CAPACITY_OPTIONS}
          />
          <Select
            label="Availability"
            value={status}
            onChange={(e) => {
              const next = e.target.value;
              setStatus(next === "AVAILABLE" ? "AVAILABLE" : "");
              setPage(0);
            }}
            options={AVAILABILITY_OPTIONS}
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              setPage(0);
            }}
          />
          <Input
            label="Check-out"
            type="date"
            value={checkOutDate}
            min={getNextDayIso(checkInDate || todayIso)}
            error={
              dateRangeInvalid
                ? "Check-out date must be after check-in date."
                : undefined
            }
            onChange={(e) => {
              setCheckOutDate(e.target.value);
              setPage(0);
            }}
          />
          <Input
            label="Max price / night"
            type="number"
            min={0}
            step="10"
            placeholder="Any price"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(0);
            }}
          />
          <div className="flex items-end">
            <Button
              variant="secondary"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              className="w-full"
            >
              Reset filters
            </Button>
          </div>
        </div>
      </div>

      {/* Results Summary */}
      {!loading && !error && data ? (
        <div className="flex items-center justify-between text-xs text-muted">
          <p>
            Showing{" "}
            <span className="font-semibold text-foreground">{rooms.length}</span>{" "}
            of{" "}
            <span className="font-semibold text-foreground">
              {data.totalElements}
            </span>{" "}
            {data.totalElements === 1 ? "room" : "rooms"}
          </p>
        </div>
      ) : null}

      {/* Loading / Invalid Dates / Error / Empty / Results */}
      {dateRangeInvalid ? (
        <ErrorMessage
          title="Invalid stay dates"
          message="Please choose a check-out date that is after your check-in date to search availability."
        />
      ) : loading ? (
        <div
          aria-busy="true"
          aria-label="Loading rooms"
          className="grid gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-border bg-surface p-0 shadow-card"
            >
              <SkeletonBlock className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-3 p-6">
                <SkeletonBlock className="h-3 w-24" />
                <SkeletonBlock className="h-7 w-40" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-10 w-full pt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorMessage
          title="Unable to load rooms"
          message={error}
          onRetry={handleRetry}
        />
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={<BedDouble className="h-6 w-6" aria-hidden="true" />}
          title="No rooms match your criteria"
          description="Try adjusting your category, guest capacity, price limit, or selected dates to see available accommodations."
          action={
            <Button variant="outline" onClick={handleResetFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <PublicRoomCard key={room.id} room={room} />
            ))}
          </div>
          {data && data.totalPages > 1 ? (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              pageSize={data.size}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
