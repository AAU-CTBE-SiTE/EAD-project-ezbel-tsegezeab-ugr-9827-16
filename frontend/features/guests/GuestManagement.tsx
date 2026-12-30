"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Input,
  Pagination,
  SkeletonBlock,
} from "@/components/ui";
import { useDebounce } from "@/hooks";
import { ApiError, guestService } from "@/services";
import type { GuestDto, PageResponse } from "@/types";
import { GuestDetailModal } from "./GuestDetailModal";
import { GuestFormModal } from "./GuestFormModal";
import { GuestsTable } from "./GuestsTable";

const PAGE_SIZE = 10;

export function GuestManagement() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  const [data, setData] = useState<PageResponse<GuestDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestDto | null>(null);
  const [detailGuest, setDetailGuest] = useState<GuestDto | null>(null);

  useEffect(() => {
    let ignore = false;

    guestService
      .list({
        page,
        size: PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
      })
      .then((response) => {
        if (ignore) return;
        setData(response);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setData(null);
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Unable to load guests from the StayEase API Gateway.");
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page, debouncedSearch, reloadKey]);

  const triggerReload = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleResetSearch = () => {
    setSearch("");
    setPage(0);
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleOpenCreate = () => {
    setFeedback(null);
    setEditingGuest(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (guest: GuestDto) => {
    setFeedback(null);
    setDetailGuest(null);
    setEditingGuest(guest);
    setFormOpen(true);
  };

  const handleGuestSaved = (savedGuest: GuestDto, mode: "create" | "edit") => {
    setFormOpen(false);
    setEditingGuest(null);
    setFeedback(
      mode === "create"
        ? `Guest ${savedGuest.fullName} has been registered.`
        : `Guest profile for ${savedGuest.fullName} has been updated.`
    );
    if (mode === "create") {
      setPage(0);
    }
    triggerReload();
  };

  const guests = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const hasSearch = Boolean(search.trim());

  return (
    <div className="space-y-6">
      {/* Page Header (matching guests.png) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Guests, at the heart of it all.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Get to know the people who make your hotel a destination.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          Register guest
        </Button>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-status-green-border bg-status-green-bg px-4 py-3 text-status-green-fg"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-xs font-medium underline underline-offset-2 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Combined Search + Table Card (matching guests.png) */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex w-full max-w-sm items-center gap-2">
            <Input
              placeholder="Search guests..."
              aria-label="Search guests"
              value={search}
              leftIcon={<Search className="h-4 w-4" />}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
            {hasSearch ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetSearch}
                aria-label="Clear guest search"
                leftIcon={
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                Reset
              </Button>
            ) : null}
          </div>

          {!loading && !error && data ? (
            <p className="text-xs font-medium text-muted tabular-nums">
              {totalElements} {totalElements === 1 ? "guest" : "guests"}
            </p>
          ) : null}
        </div>

        {loading ? (
          <div
            aria-busy="true"
            aria-label="Loading guests"
            className="space-y-3 p-5 sm:p-6"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-5 sm:p-6">
            <ErrorMessage
              title="Unable to load guests"
              message={error}
              onRetry={triggerReload}
            />
          </div>
        ) : guests.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              icon={<Users className="h-6 w-6" aria-hidden="true" />}
              title={
                hasSearch
                  ? "No guests match your search"
                  : "No guests registered yet"
              }
              description={
                hasSearch
                  ? "Try a different name, email address, or phone number."
                  : "Register your first guest to manage profiles and create reservations."
              }
              action={
                hasSearch ? (
                  <Button variant="outline" onClick={handleResetSearch}>
                    Clear search
                  </Button>
                ) : (
                  <Button
                    onClick={handleOpenCreate}
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  >
                    Register guest
                  </Button>
                )
              }
              className="border-0 bg-transparent"
            />
          </div>
        ) : (
          <GuestsTable
            guests={guests}
            onView={setDetailGuest}
            onEdit={handleOpenEdit}
          />
        )}
      </Card>

      {data && data.totalPages > 1 ? (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          pageSize={data.size}
          onPageChange={setPage}
        />
      ) : null}

      {/* Guest Detail & Reservation History Modal */}
      <GuestDetailModal
        open={Boolean(detailGuest)}
        guest={detailGuest}
        onClose={() => setDetailGuest(null)}
        onEdit={handleOpenEdit}
      />

      {/* Register / Edit Guest Modal */}
      {formOpen ? (
        <GuestFormModal
          key={editingGuest?.id ?? "create-guest"}
          open={formOpen}
          guest={editingGuest}
          onClose={() => {
            setFormOpen(false);
            setEditingGuest(null);
          }}
          onSaved={handleGuestSaved}
        />
      ) : null}
    </div>
  );
}
