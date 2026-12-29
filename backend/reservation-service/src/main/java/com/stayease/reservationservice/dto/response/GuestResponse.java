package com.stayease.reservationservice.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record GuestResponse(
        UUID id,
        String fullName,
        String email,
        String phone,
        String address,
        String idDocumentNumber,
        String nationality,
        String notes,
        long totalStays,
        LocalDate lastStayDate,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
