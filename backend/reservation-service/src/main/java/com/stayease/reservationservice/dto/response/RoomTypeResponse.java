package com.stayease.reservationservice.dto.response;

import java.math.BigDecimal;

public record RoomTypeResponse(
        Long id,
        String name,
        String description,
        Integer maxOccupancy,
        BigDecimal basePrice
) {
}