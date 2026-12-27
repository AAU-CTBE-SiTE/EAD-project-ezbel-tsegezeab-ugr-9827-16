package com.stayease.hotelservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RoomRequest(

        @NotBlank(message = "Room number is required")
        @Size(max = 20, message = "Room number cannot exceed 20 characters")
        String roomNumber,

        Integer floor,

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,

        @NotNull(message = "Room type ID is required")
        @Positive(message = "Room type ID must be positive")
        Long roomTypeId

) {
}