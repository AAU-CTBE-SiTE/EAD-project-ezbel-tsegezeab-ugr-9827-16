/**
 * Reservation Service DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

import type { PaginationParams } from "./common";
import type { RoomCategory } from "./room";

export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED";

export interface ReservationDto {
  id: string;
  reservationCode: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  roomCategory: RoomCategory;
  checkInDate: string; // ISO date YYYY-MM-DD
  checkOutDate: string; // ISO date YYYY-MM-DD
  numberOfGuests: number;
  nights: number;
  pricePerNight: number;
  totalAmount: number;
  currency: string;
  status: ReservationStatus;
  specialRequests?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateReservationRequest {
  guestId?: string; // Required for ADMIN/RECEPTIONIST; resolved from JWT for CUSTOMER
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  specialRequests?: string;
}

export interface UpdateReservationRequest {
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  specialRequests?: string;
}

export interface UpdateReservationStatusRequest {
  status: ReservationStatus;
  reason?: string;
}

export interface ReservationFilterParams extends PaginationParams {
  search?: string;
  status?: ReservationStatus;
  checkInFrom?: string;
  checkInTo?: string;
  guestId?: string;
  roomId?: string;
}

/**
 * Valid business lifecycle transitions enforced by backend (mirrored for UI affordances only).
 * PENDING -> CONFIRMED -> CHECKED_IN -> CHECKED_OUT
 * Cancellation permitted from PENDING or CONFIRMED.
 */
export const ALLOWED_RESERVATION_TRANSITIONS: Record<
  ReservationStatus,
  readonly ReservationStatus[]
> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["CHECKED_OUT"],
  CHECKED_OUT: [],
  CANCELLED: [],
};
