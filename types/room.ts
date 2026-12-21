/**
 * Hotel Service — Room DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

import type { PaginationParams } from "./common";

export type RoomCategory = "SINGLE" | "DOUBLE" | "DELUXE" | "SUITE";

export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";

export interface RoomDto {
  id: string;
  roomNumber: string;
  name: string;
  category: RoomCategory;
  status: RoomStatus;
  pricePerNight: number;
  currency: string;
  floor: number;
  capacity: number;
  sizeSqm?: number;
  description: string;
  amenities: string[];
  imageUrls: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoomRequest {
  roomNumber: string;
  name: string;
  category: RoomCategory;
  pricePerNight: number;
  floor: number;
  capacity: number;
  sizeSqm?: number;
  description: string;
  amenities: string[];
  imageUrls?: string[];
}

export interface UpdateRoomRequest extends Partial<CreateRoomRequest> {
  status?: RoomStatus;
}

export interface UpdateRoomStatusRequest {
  status: RoomStatus;
}

export interface RoomFilterParams extends PaginationParams {
  search?: string;
  category?: RoomCategory;
  status?: RoomStatus;
  minPrice?: number;
  maxPrice?: number;
  capacity?: number;
  checkInDate?: string; // ISO date YYYY-MM-DD
  checkOutDate?: string; // ISO date YYYY-MM-DD
}
