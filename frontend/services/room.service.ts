/**
 * Hotel Service — Room API contract (PENDING backend Hotel Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import { buildQueryString } from "@/lib/utils";
import type {
  CreateRoomRequest,
  PageResponse,
  RoomDto,
  RoomFilterParams,
  RoomImageUploadResponse,
  UpdateRoomRequest,
  UpdateRoomStatusRequest,
} from "@/types";
import { apiClient, uploadGatewayFile } from "./api-client";

export const roomService = {
  list(params?: RoomFilterParams): Promise<PageResponse<RoomDto>> {
    const qs = buildQueryString(params as Record<string, string | number | undefined>);
    return apiClient.get<PageResponse<RoomDto>>(`${API_PATHS.rooms}${qs}`);
  },

  getById(id: string): Promise<RoomDto> {
    return apiClient.get<RoomDto>(`${API_PATHS.rooms}/${encodeURIComponent(id)}`);
  },

  create(payload: CreateRoomRequest): Promise<RoomDto> {
    return apiClient.post<RoomDto>(API_PATHS.rooms, payload);
  },

  update(id: string, payload: UpdateRoomRequest): Promise<RoomDto> {
    return apiClient.put<RoomDto>(
      `${API_PATHS.rooms}/${encodeURIComponent(id)}`,
      payload
    );
  },

  updateStatus(id: string, payload: UpdateRoomStatusRequest): Promise<RoomDto> {
    return apiClient.patch<RoomDto>(
      `${API_PATHS.rooms}/${encodeURIComponent(id)}/status`,
      payload
    );
  },

  remove(id: string): Promise<void> {
    return apiClient.delete<void>(`${API_PATHS.rooms}/${encodeURIComponent(id)}`);
  },

  uploadImage(
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<RoomImageUploadResponse> {
    return uploadGatewayFile<RoomImageUploadResponse>(
      API_PATHS.roomImages,
      file,
      onProgress
    );
  },

  deleteImage(imageId: string): Promise<void> {
    return apiClient.delete<void>(
      `${API_PATHS.roomImages}/${encodeURIComponent(imageId)}`
    );
  },
};
