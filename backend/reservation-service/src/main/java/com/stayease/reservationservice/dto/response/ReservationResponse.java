package com.stayease.reservationservice.dto.response;

import com.stayease.reservationservice.enums.ReservationStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record ReservationResponse(
        Long id,
        String reservationCode,
        UUID guestId,
        String guestName,
        String guestEmail,
        UUID customerId,
        Long roomId,
        String roomNumber,
        String roomName,
        String roomCategory,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        Integer numberOfGuests,
        long nights,
        BigDecimal pricePerNight,
        BigDecimal totalAmount,
        String currency,
        ReservationStatus status,
        String specialRequests,
        String cancellationReason,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
