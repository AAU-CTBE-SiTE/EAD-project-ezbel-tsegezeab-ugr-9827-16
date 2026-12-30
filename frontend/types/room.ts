/**
 * Hotel Service — Room & Room Type DTO contracts aligned with Spring Boot Hotel Service.
 */

import type { PaginationParams } from "./common";

export type RoomCategory = "SINGLE" | "DOUBLE" | "DELUXE" | "SUITE";

export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "MAINTENANCE" | "INACTIVE";

export interface RoomTypeDto {
  id: number;
  name: string;
  description?: string;
  maxOccupancy: number;
  basePrice: number;
}

export interface RoomTypeRequest {
  name: string;
  description?: string;
  maxOccupancy: number;
  basePrice: number;
}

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
  roomTypeId?: number;
  roomTypeName?: string;
  amenities: string[];
  imageUrls: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoomRequest {
  roomNumber: string;
  name?: string;
  roomTypeId: number;
  floor?: number;
  sizeSqm?: number;
  description?: string;
  status?: RoomStatus;
  amenities?: string[];
  imageUrls?: string[];
}

export type UpdateRoomRequest = CreateRoomRequest;

export interface UpdateRoomStatusRequest {
  status: RoomStatus;
}

export interface RoomImageUploadResponse {
  id: string;
  url: string;
  contentType: string;
  originalFilename: string;
  sizeBytes: number;
}

export interface RoomFilterParams extends PaginationParams {
  search?: string;
  category?: RoomCategory;
  roomTypeId?: number;
  status?: RoomStatus;
  minPrice?: number;
  maxPrice?: number;
  capacity?: number;
  checkInDate?: string; // ISO date YYYY-MM-DD
  checkOutDate?: string; // ISO date YYYY-MM-DD
}
