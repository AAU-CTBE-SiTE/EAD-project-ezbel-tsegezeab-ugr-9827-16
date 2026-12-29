package com.stayease.hotelservice.dto.request;

import com.stayease.hotelservice.entity.RoomStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateRoomStatusRequest(
        @NotNull(message = "Room status is required")
        RoomStatus status
) {
}
