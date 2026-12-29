package com.stayease.hotelservice.dto;

public record UserPreferencesDto(
        boolean emailNotifications,
        boolean reservationAlerts,
        boolean dailySummaryReport,
        boolean compactTables
) {
}
