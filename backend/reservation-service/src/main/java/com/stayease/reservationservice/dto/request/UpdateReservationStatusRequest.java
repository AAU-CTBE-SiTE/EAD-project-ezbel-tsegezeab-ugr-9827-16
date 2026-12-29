package com.stayease.reservationservice.dto.request;

import com.stayease.reservationservice.enums.ReservationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateReservationStatusRequest(
        @NotNull(message = "Reservation status is required")
        ReservationStatus status,

        @Size(max = 500, message = "Reason cannot exceed 500 characters")
        String reason
) {
}
