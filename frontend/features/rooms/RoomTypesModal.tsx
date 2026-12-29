"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  ErrorMessage,
  Input,
  LoadingState,
  Modal,
  Textarea,
} from "@/components/ui";
import { pickFieldErrors } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { ApiError, roomTypeService } from "@/services";
import type { RoomTypeDto, RoomTypeRequest } from "@/types";

export interface RoomTypesModalProps {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
}

const ALLOWED_KEYS = ["name", "description", "maxOccupancy", "basePrice"] as const;

export function RoomTypesModal({
  open,
  onClose,
  onChanged,
}: RoomTypesModalProps) {
  const [types, setTypes] = useState<RoomTypeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState<RoomTypeDto | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [maxOccupancy, setMaxOccupancy] = useState("2");
  const [basePrice, setBasePrice] = useState("");
  const [formErrors, setFormErrors] = useState<Partial<Record<(typeof ALLOWED_KEYS)[number], string>>>({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<RoomTypeDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let ignore = false;

    roomTypeService
      .list()
      .then((res) => {
        if (ignore) return;
        setTypes(res);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err instanceof ApiError ? err.message : "Unable to load room types.");
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [open, reloadKey]);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setMaxOccupancy("2");
    setBasePrice("");
    setFormErrors({});
    setSubmitError(null);
  };

  const startEdit = (rt: RoomTypeDto) => {
    setEditing(rt);
    setName(rt.name);
    setDescription(rt.description ?? "");
    setMaxOccupancy(String(rt.maxOccupancy));
    setBasePrice(String(rt.basePrice));
    setFormErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const next: Partial<Record<(typeof ALLOWED_KEYS)[number], string>> = {};
    if (name.trim().length < 2) next.name = "Room type name is required.";
    const occ = Number(maxOccupancy);
    if (!Number.isInteger(occ) || occ < 1) next.maxOccupancy = "Must be at least 1.";
    const price = Number(basePrice);
    if (!Number.isFinite(price) || price <= 0) next.basePrice = "Must be greater than 0.";
    setFormErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload: RoomTypeRequest = {
      name: name.trim(),
      description: description.trim() || undefined,
      maxOccupancy: occ,
      basePrice: price,
    };

    setSaving(true);
    try {
      if (editing) {
        await roomTypeService.update(editing.id, payload);
      } else {
        await roomTypeService.create(payload);
      }
      resetForm();
      setLoading(true);
      setReloadKey((k) => k + 1);
      onChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormErrors((prev) => ({
          ...prev,
          ...pickFieldErrors(err.fieldErrors, ALLOWED_KEYS),
        }));
        setSubmitError(err.message);
      } else {
        setSubmitError("Unable to save room type.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setSubmitError(null);
    try {
      await roomTypeService.remove(deleteTarget.id);
      setDeleteTarget(null);
      if (editing?.id === deleteTarget.id) resetForm();
      setLoading(true);
      setReloadKey((k) => k + 1);
      onChanged();
    } catch (err) {
      setDeleteTarget(null);
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Unable to delete room type. It may be assigned to existing rooms."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Room types & categories"
        description="Manage room categories, nightly base prices, and maximum occupancy."
        size="lg"
        footer={
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            noValidate
            className="space-y-4 rounded-lg border border-border bg-background/60 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wider">
                {editing ? `Edit: ${editing.name}` : "Add room type"}
              </p>
              {editing ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="cursor-pointer text-xs font-medium text-primary hover:underline"
                >
                  Cancel edit
                </button>
              ) : null}
            </div>

            {submitError ? (
              <ErrorMessage title="Room type error" message={submitError} />
            ) : null}

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Name"
                required
                placeholder="e.g. Deluxe King"
                value={name}
                error={formErrors.name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Max occupancy"
                type="number"
                required
                min={1}
                step="1"
                value={maxOccupancy}
                error={formErrors.maxOccupancy}
                onChange={(e) => setMaxOccupancy(e.target.value)}
              />
              <Input
                label="Base price / night"
                type="number"
                required
                min={0.01}
                step="0.01"
                placeholder="180"
                value={basePrice}
                error={formErrors.basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
              />
            </div>

            <Textarea
              label="Description"
              rows={2}
              placeholder="Optional description of this room category..."
              value={description}
              error={formErrors.description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <Button
              type="submit"
              size="sm"
              isLoading={saving}
              leftIcon={!editing ? <Plus className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
            >
              {editing ? "Save changes" : "Add room type"}
            </Button>
          </form>

          {loading ? (
            <LoadingState message="Loading room types..." size="sm" />
          ) : error ? (
            <ErrorMessage title="Unable to load room types" message={error} />
          ) : types.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">
              No room types created yet. Add one above before creating rooms.
            </p>
          ) : (
            <div className="divide-y divide-border/70 rounded-lg border border-border bg-surface">
              {types.map((rt) => (
                <div
                  key={rt.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{rt.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatCurrency(rt.basePrice)} / night &middot; Up to{" "}
                      {rt.maxOccupancy} {rt.maxOccupancy === 1 ? "guest" : "guests"}
                      {rt.description ? ` · ${rt.description}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(rt)}
                      aria-label={`Edit ${rt.name}`}
                      leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(rt)}
                      aria-label={`Delete ${rt.name}`}
                      className="text-status-red-fg hover:bg-status-red-bg hover:text-status-red-fg"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete room type "${deleteTarget?.name ?? ""}"?`}
        description="Room types currently assigned to rooms cannot be deleted."
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
