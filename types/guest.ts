/**
 * Reservation Service — Guest DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

import type { PaginationParams } from "./common";

export interface GuestDto {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address?: string;
  idDocumentNumber?: string;
  nationality?: string;
  notes?: string;
  totalStays?: number;
  lastStayDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateGuestRequest {
  fullName: string;
  email: string;
  phone: string;
  address?: string;
  idDocumentNumber?: string;
  nationality?: string;
  notes?: string;
}

export type UpdateGuestRequest = Partial<CreateGuestRequest>;

export interface GuestFilterParams extends PaginationParams {
  search?: string;
}
