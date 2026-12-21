/**
 * Auth/User Service — Staff DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

import type { UserRole } from "./auth";
import type { PaginationParams } from "./common";

export type StaffRole = Extract<UserRole, "ADMIN" | "RECEPTIONIST">;

export interface StaffDto {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: StaffRole;
  active: boolean;
  department?: string;
  jobTitle?: string;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateStaffRequest {
  fullName: string;
  email: string;
  phone?: string;
  role: StaffRole;
  department?: string;
  jobTitle?: string;
  temporaryPassword: string;
}

export interface UpdateStaffRequest {
  fullName?: string;
  phone?: string;
  role?: StaffRole;
  department?: string;
  jobTitle?: string;
  active?: boolean;
}

export interface StaffFilterParams extends PaginationParams {
  search?: string;
  role?: StaffRole;
  active?: boolean;
}
