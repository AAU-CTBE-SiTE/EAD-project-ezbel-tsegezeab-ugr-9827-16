"use client";

import { ArrowRight, Pencil } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import type { GuestDto } from "@/types";

export interface GuestsTableProps {
  guests: GuestDto[];
  onView: (guest: GuestDto) => void;
  onEdit: (guest: GuestDto) => void;
}

const AVATAR_TONES = [
  "bg-sage text-primary",
  "bg-[#f3ead8] text-[#6d5222]",
  "bg-[#e3eef7] text-[#1e4d73]",
  "bg-[#f5e6e1] text-[#7a3f30]",
] as const;

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GU";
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

export function GuestsTable({ guests, onView, onEdit }: GuestsTableProps) {
  return (
    <TableContainer className="rounded-none border-x-0 border-b-0 shadow-none">
      <Table className="min-w-[680px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Guest</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Reservations</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {guests.map((guest) => (
            <TableRow key={guest.id}>
              <TableCell>
                <button
                  type="button"
                  onClick={() => onView(guest)}
                  className="flex cursor-pointer items-center gap-3 text-left transition-colors hover:text-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${getAvatarTone(
                      guest.id
                    )}`}
                  >
                    {getInitials(guest.fullName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {guest.fullName}
                    </p>
                    {guest.nationality ? (
                      <p className="truncate text-xs text-muted">
                        {guest.nationality}
                      </p>
                    ) : null}
                  </div>
                </button>
              </TableCell>

              <TableCell className="text-muted">{guest.email}</TableCell>

              <TableCell className="whitespace-nowrap text-muted tabular-nums">
                {guest.phone}
              </TableCell>

              <TableCell className="whitespace-nowrap tabular-nums">
                {typeof guest.totalStays === "number" ? guest.totalStays : "—"}
              </TableCell>

              <TableCell className="text-right">
                <div className="inline-flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(guest)}
                    aria-label={`Edit guest ${guest.fullName}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onView(guest)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted hover:text-primary whitespace-nowrap"
                  >
                    <span>View guest</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
