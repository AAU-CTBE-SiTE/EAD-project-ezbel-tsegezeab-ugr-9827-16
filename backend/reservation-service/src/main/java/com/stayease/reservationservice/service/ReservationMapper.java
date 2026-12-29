package com.stayease.reservationservice.service;

import com.stayease.reservationservice.dto.response.ReservationResponse;
import com.stayease.reservationservice.entity.Guest;
import com.stayease.reservationservice.entity.Reservation;

import java.time.temporal.ChronoUnit;

final class ReservationMapper {

    private ReservationMapper() {}

    static ReservationResponse toResponse(Reservation r) {
        Guest guest = r.getGuest();
        long nights = Math.max(0, ChronoUnit.DAYS.between(r.getCheckInDate(), r.getCheckOutDate()));
        return new ReservationResponse(
                r.getId(),
                r.getReservationReference(),
                guest != null ? guest.getId() : null,
                guest != null ? guest.getFullName() : "Guest",
                guest != null ? guest.getEmail() : "",
                r.getCustomerId(),
                r.getRoomId(),
                r.getRoomNumber() != null ? r.getRoomNumber() : String.valueOf(r.getRoomId()),
                r.getRoomName() != null ? r.getRoomName() : "Room " + r.getRoomId(),
                r.getRoomCategory() != null ? r.getRoomCategory() : "SINGLE",
                r.getCheckInDate(),
                r.getCheckOutDate(),
                r.getNumberOfGuests(),
                nights,
                r.getPricePerNight(),
                r.getTotalPrice(),
                r.getCurrency() != null ? r.getCurrency() : "USD",
                r.getStatus(),
                r.getSpecialRequests(),
                r.getCancellationReason(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }
}
