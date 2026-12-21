/**
 * Hotel Property & User Preferences API contract
 * (PENDING backend Hotel/Auth Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import type { PropertySettingsDto, UserPreferencesDto } from "@/types";
import { apiClient } from "./api-client";

export const settingsService = {
  getProperty(): Promise<PropertySettingsDto> {
    return apiClient.get<PropertySettingsDto>(API_PATHS.settingsProperty);
  },

  updateProperty(payload: PropertySettingsDto): Promise<PropertySettingsDto> {
    return apiClient.put<PropertySettingsDto>(API_PATHS.settingsProperty, payload);
  },

  getPreferences(): Promise<UserPreferencesDto> {
    return apiClient.get<UserPreferencesDto>(API_PATHS.settingsPreferences);
  },

  updatePreferences(payload: UserPreferencesDto): Promise<UserPreferencesDto> {
    return apiClient.put<UserPreferencesDto>(
      API_PATHS.settingsPreferences,
      payload
    );
  },
};
