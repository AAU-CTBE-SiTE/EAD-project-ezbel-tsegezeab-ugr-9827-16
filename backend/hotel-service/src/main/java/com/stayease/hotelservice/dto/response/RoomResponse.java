package com.stayease.hotelservice.dto.response;

import com.stayease.hotelservice.entity.RoomStatus;

import java.math.BigDecimal;
import java.util.List;

public record RoomResponse(
        Long id,
        String roomNumber,
        String name,
        String category,
        Integer floor,
        Integer capacity,
        Integer sizeSqm,
        BigDecimal pricePerNight,
        String currency,
        String description,
        RoomStatus status,
        Long roomTypeId,
        String roomTypeName,
        List<String> amenities,
        List<String> imageUrls
) {
}
