package com.stayease.reservationservice.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

public record CreateReservationRequest(
        // Required for ADMIN/RECEPTIONIST; ignored and resolved from JWT for CUSTOMER
        UUID guestId,

        @NotNull(message = "Room ID is required")
        @Positive(message = "Room ID must be positive")
        Long roomId,

        @NotNull(message = "Check-in date is required")
        @FutureOrPresent(message = "Check-in date cannot be in the past")
        LocalDate checkInDate,

        @NotNull(message = "Check-out date is required")
        @Future(message = "Check-out date must be in the future")
        LocalDate checkOutDate,

        @NotNull(message = "Number of guests is required")
        @Positive(message = "Number of guests must be at least 1")
        Integer numberOfGuests,

        @Size(max = 1000, message = "Special requests cannot exceed 1000 characters")
        String specialRequests
) {
}
