/**
 * Staff management API contract (PENDING backend Auth/User Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import { buildQueryString } from "@/lib/utils";
import type {
  CreateStaffRequest,
  PageResponse,
  StaffDto,
  StaffFilterParams,
  UpdateStaffRequest,
} from "@/types";
import { apiClient } from "./api-client";

export const staffService = {
  list(params?: StaffFilterParams): Promise<PageResponse<StaffDto>> {
    const qs = buildQueryString(
      params as Record<string, string | number | boolean | undefined>
    );
    return apiClient.get<PageResponse<StaffDto>>(`${API_PATHS.staff}${qs}`);
  },

  getById(id: string): Promise<StaffDto> {
    return apiClient.get<StaffDto>(`${API_PATHS.staff}/${encodeURIComponent(id)}`);
  },

  create(payload: CreateStaffRequest): Promise<StaffDto> {
    return apiClient.post<StaffDto>(API_PATHS.staff, payload);
  },

  update(id: string, payload: UpdateStaffRequest): Promise<StaffDto> {
    return apiClient.put<StaffDto>(
      `${API_PATHS.staff}/${encodeURIComponent(id)}`,
      payload
    );
  },

  setActive(id: string, active: boolean): Promise<StaffDto> {
    return apiClient.patch<StaffDto>(
      `${API_PATHS.staff}/${encodeURIComponent(id)}/status`,
      { active }
    );
  },
};
