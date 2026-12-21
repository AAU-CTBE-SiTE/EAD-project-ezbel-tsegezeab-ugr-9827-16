/**
 * Hotel Settings DTO contracts (PENDING verification against Springdoc OpenAPI).
 */

export interface PropertySettingsDto {
  hotelName: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  checkInTime: string; // e.g., "14:00"
  checkOutTime: string; // e.g., "12:00"
  currency: string; // e.g., "USD"
  timezone: string;
}

export interface UserPreferencesDto {
  emailNotifications: boolean;
  reservationAlerts: boolean;
  dailySummaryReport: boolean;
  compactTables: boolean;
}
