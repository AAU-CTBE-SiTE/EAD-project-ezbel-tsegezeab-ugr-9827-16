"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  UserCog,
} from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Input,
  Pagination,
  Select,
  SkeletonBlock,
  StatusBadge,
} from "@/components/ui";
import { useAuth, useDebounce } from "@/hooks";
import { USER_ROLE_LABELS } from "@/lib/constants";
import { ApiError, staffService } from "@/services";
import type { PageResponse, StaffDto, StaffRole } from "@/types";
import { StaffDetailModal } from "./StaffDetailModal";
import { StaffFormModal } from "./StaffFormModal";

const ROLE_FILTER_OPTIONS = [
  { label: "All roles", value: "" },
  { label: "Administrator", value: "ADMIN" },
  { label: "Receptionist", value: "RECEPTIONIST" },
] as const;

const ACTIVE_FILTER_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: "Active", value: "true" },
  { label: "Inactive", value: "false" },
] as const;

const AVATAR_TONES = [
  "bg-sage text-primary",
  "bg-[#f3ead8] text-[#6d5222]",
  "bg-[#e3eef7] text-[#1e4d73]",
  "bg-[#f5e6e1] text-[#7a3f30]",
] as const;

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function getAvatarTone(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash + id.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[hash] ?? AVATAR_TONES[0];
}

const PAGE_SIZE = 9;

export function StaffManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<StaffRole | "">("");
  const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  const [data, setData] = useState<PageResponse<StaffDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffDto | null>(null);
  const [detailStaff, setDetailStaff] = useState<StaffDto | null>(null);
  const [toggleTarget, setToggleTarget] = useState<StaffDto | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    staffService
      .list({
        page,
        size: PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
        role: roleFilter || undefined,
        active:
          activeFilter === ""
            ? undefined
            : activeFilter === "true",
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
          setError(
            "Unable to load staff accounts from the StayEase API Gateway."
          );
        }
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page, debouncedSearch, roleFilter, activeFilter, reloadKey]);

  const triggerReload = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setRoleFilter("");
    setActiveFilter("");
    setPage(0);
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleSaved = (saved: StaffDto, mode: "create" | "edit") => {
    setFormOpen(false);
    setEditingStaff(null);
    setActionError(null);
    setFeedback(
      mode === "create"
        ? `Staff account created for ${saved.fullName}.`
        : `Staff account updated for ${saved.fullName}.`
    );
    if (mode === "create") setPage(0);
    triggerReload();
  };

  const handleConfirmToggleActive = async () => {
    if (!toggleTarget) return;
    const nextActive = !toggleTarget.active;

    setActionError(null);
    setFeedback(null);
    setUpdatingId(toggleTarget.id);

    try {
      const updated = await staffService.setActive(toggleTarget.id, nextActive);
      setData((prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : prev
      );
      setDetailStaff((prev) => (prev?.id === updated.id ? updated : prev));
      setFeedback(
        `${updated.fullName}'s account is now ${
          updated.active ? "active" : "inactive"
        }.`
      );
      setToggleTarget(null);
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      setToggleTarget(null);
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError(
          `Unable to update account status for ${toggleTarget.fullName}.`
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const staffList = data?.content ?? [];
  const hasFilters = Boolean(search.trim() || roleFilter || activeFilter);

  return (
    <div className="space-y-6">
      {/* Header matching staff.png */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Good hospitality is a team effort.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Meet the people behind every thoughtful detail.
          </p>
        </div>

        {isAdmin ? (
          <Button
            onClick={() => {
              setActionError(null);
              setFeedback(null);
              setEditingStaff(null);
              setFormOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            className="self-start sm:self-auto"
          >
            Add staff member
          </Button>
        ) : null}
      </div>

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

      {actionError ? (
        <ErrorMessage
          title="Staff action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
          retryLabel="Dismiss"
        />
      ) : null}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-3xl">
          <Input
            placeholder="Search staff..."
            aria-label="Search staff"
            value={search}
            leftIcon={<Search className="h-4 w-4" />}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          <Select
            aria-label="Filter by role"
            value={roleFilter}
            options={ROLE_FILTER_OPTIONS}
            onChange={(e) => {
              setRoleFilter(e.target.value as StaffRole | "");
              setPage(0);
            }}
          />
          <Select
            aria-label="Filter by account status"
            value={activeFilter}
            options={ACTIVE_FILTER_OPTIONS}
            onChange={(e) => {
              setActiveFilter(e.target.value as "" | "true" | "false");
              setPage(0);
            }}
          />
        </div>

        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Reset
          </Button>
        ) : null}
      </div>

      {/* Card Grid matching staff.png */}
      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading staff"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="flex flex-col items-center gap-3 p-6">
              <SkeletonBlock className="h-14 w-14 rounded-full" />
              <SkeletonBlock className="h-5 w-36" />
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-3 w-44" />
            </Card>
          ))}
        </div>
      ) : error ? (
        <ErrorMessage
          title="Unable to load staff"
          message={error}
          onRetry={triggerReload}
        />
      ) : staffList.length === 0 ? (
        <EmptyState
          icon={<UserCog className="h-6 w-6" aria-hidden="true" />}
          title={
            hasFilters
              ? "No staff members match your filters"
              : "No staff accounts found"
          }
          description={
            hasFilters
              ? "Try clearing your search or selecting another role or status."
              : "Add your first staff member to manage team roles and hotel operations."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={handleResetFilters}>
                Clear filters
              </Button>
            ) : isAdmin ? (
              <Button
                onClick={() => {
                  setEditingStaff(null);
                  setFormOpen(true);
                }}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add staff member
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {staffList.map((member) => (
              <Card
                key={member.id}
                className="flex flex-col items-center p-6 text-center transition-shadow hover:shadow-elevated"
              >
                <div
                  aria-hidden="true"
                  className={`flex h-14 w-14 items-center justify-center rounded-full text-sm font-semibold ${getAvatarTone(
                    member.id
                  )}`}
                >
                  {getInitials(member.fullName)}
                </div>

                <h2 className="mt-4 font-sans text-base font-semibold text-foreground">
                  {member.fullName}
                </h2>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <StatusBadge
                    label={USER_ROLE_LABELS[member.role]}
                    tone={member.role === "ADMIN" ? "blue" : "green"}
                  />
                </div>

                <p className="mt-2.5 max-w-full truncate text-xs text-muted">
                  {member.email}
                </p>

                <div className="mt-5 w-full border-t border-border/80 pt-3.5 text-xs text-muted">
                  {member.jobTitle || member.department
                    ? [member.jobTitle, member.department]
                        .filter(Boolean)
                        .join(" · ")
                    : "Hotel Operations"}
                </div>

                <div className="mt-3 flex w-full items-center justify-between border-t border-border/70 pt-3.5">
                  <StatusBadge
                    label={member.active ? "Active" : "Inactive"}
                    tone={member.active ? "green" : "red"}
                  />
                  <button
                    type="button"
                    onClick={() => setDetailStaff(member)}
                    className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                  >
                    Manage
                  </button>
                </div>
              </Card>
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

      {/* Detail Modal */}
      <StaffDetailModal
        open={Boolean(detailStaff)}
        staff={detailStaff}
        isUpdatingStatus={Boolean(detailStaff && updatingId === detailStaff.id)}
        onClose={() => setDetailStaff(null)}
        onEdit={(member) => {
          setDetailStaff(null);
          setEditingStaff(member);
          setFormOpen(true);
        }}
        onToggleActive={(member) => {
          setDetailStaff(null);
          setToggleTarget(member);
        }}
      />

      {/* Add / Edit Modal */}
      {formOpen && isAdmin ? (
        <StaffFormModal
          key={editingStaff?.id ?? "create-staff"}
          open={formOpen}
          staff={editingStaff}
          onClose={() => {
            setFormOpen(false);
            setEditingStaff(null);
          }}
          onSaved={handleSaved}
        />
      ) : null}

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.active
            ? `Deactivate ${toggleTarget.fullName}?`
            : `Activate ${toggleTarget?.fullName ?? "account"}?`
        }
        description={
          toggleTarget?.active
            ? "This user will no longer be able to sign in until reactivated by an administrator."
            : "This user will regain access to StayEase according to their assigned role."
        }
        confirmLabel={toggleTarget?.active ? "Deactivate" : "Activate"}
        variant={toggleTarget?.active ? "danger" : "primary"}
        isLoading={Boolean(toggleTarget && updatingId === toggleTarget.id)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => void handleConfirmToggleActive()}
      />
    </div>
  );
}
