package com.stayease.hotelservice.dto.response;

import com.stayease.hotelservice.entity.RoomStatus;

public record RoomResponse(
        Long id,
        String roomNumber,
        Integer floor,
        String description,
        RoomStatus status,
        Long roomTypeId,
        String roomTypeName
) {
}