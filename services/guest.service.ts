/**
 * Guest API contract (PENDING backend Reservation Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import { buildQueryString } from "@/lib/utils";
import type {
  CreateGuestRequest,
  GuestDto,
  GuestFilterParams,
  PageResponse,
  ReservationDto,
  UpdateGuestRequest,
} from "@/types";
import { apiClient } from "./api-client";

export const guestService = {
  list(params?: GuestFilterParams): Promise<PageResponse<GuestDto>> {
    const qs = buildQueryString(params as Record<string, string | number | undefined>);
    return apiClient.get<PageResponse<GuestDto>>(`${API_PATHS.guests}${qs}`);
  },

  getById(id: string): Promise<GuestDto> {
    return apiClient.get<GuestDto>(`${API_PATHS.guests}/${encodeURIComponent(id)}`);
  },

  getReservations(id: string): Promise<PageResponse<ReservationDto>> {
    return apiClient.get<PageResponse<ReservationDto>>(
      `${API_PATHS.guests}/${encodeURIComponent(id)}/reservations`
    );
  },

  create(payload: CreateGuestRequest): Promise<GuestDto> {
    return apiClient.post<GuestDto>(API_PATHS.guests, payload);
  },

  update(id: string, payload: UpdateGuestRequest): Promise<GuestDto> {
    return apiClient.put<GuestDto>(
      `${API_PATHS.guests}/${encodeURIComponent(id)}`,
      payload
    );
  },
};
