/**
 * Reservation Service API contract (PENDING backend Reservation Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import { buildQueryString } from "@/lib/utils";
import type {
  CreateReservationRequest,
  PageResponse,
  ReservationDto,
  ReservationFilterParams,
  UpdateReservationStatusRequest,
} from "@/types";
import { apiClient } from "./api-client";

export const reservationService = {
  list(params?: ReservationFilterParams): Promise<PageResponse<ReservationDto>> {
    const qs = buildQueryString(params as Record<string, string | number | undefined>);
    return apiClient.get<PageResponse<ReservationDto>>(
      `${API_PATHS.reservations}${qs}`
    );
  },

  listMine(
    params?: Pick<ReservationFilterParams, "page" | "size" | "status">
  ): Promise<PageResponse<ReservationDto>> {
    const qs = buildQueryString(params as Record<string, string | number | undefined>);
    return apiClient.get<PageResponse<ReservationDto>>(
      `${API_PATHS.myReservations}${qs}`
    );
  },

  getById(id: string): Promise<ReservationDto> {
    return apiClient.get<ReservationDto>(
      `${API_PATHS.reservations}/${encodeURIComponent(id)}`
    );
  },

  create(payload: CreateReservationRequest): Promise<ReservationDto> {
    return apiClient.post<ReservationDto>(API_PATHS.reservations, payload);
  },

  updateStatus(
    id: string,
    payload: UpdateReservationStatusRequest
  ): Promise<ReservationDto> {
    return apiClient.patch<ReservationDto>(
      `${API_PATHS.reservations}/${encodeURIComponent(id)}/status`,
      payload
    );
  },
};
