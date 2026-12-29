/**
 * Hotel Service — Room Types API client.
 */

import { API_PATHS } from "@/lib/constants";
import type { RoomTypeDto, RoomTypeRequest } from "@/types";
import { apiClient } from "./api-client";

export const roomTypeService = {
  list(): Promise<RoomTypeDto[]> {
    return apiClient.get<RoomTypeDto[]>(API_PATHS.roomTypes);
  },

  getById(id: number): Promise<RoomTypeDto> {
    return apiClient.get<RoomTypeDto>(`${API_PATHS.roomTypes}/${encodeURIComponent(String(id))}`);
  },

  create(payload: RoomTypeRequest): Promise<RoomTypeDto> {
    return apiClient.post<RoomTypeDto>(API_PATHS.roomTypes, payload);
  },

  update(id: number, payload: RoomTypeRequest): Promise<RoomTypeDto> {
    return apiClient.put<RoomTypeDto>(
      `${API_PATHS.roomTypes}/${encodeURIComponent(String(id))}`,
      payload
    );
  },

  remove(id: number): Promise<void> {
    return apiClient.delete<void>(`${API_PATHS.roomTypes}/${encodeURIComponent(String(id))}`);
  },
};
