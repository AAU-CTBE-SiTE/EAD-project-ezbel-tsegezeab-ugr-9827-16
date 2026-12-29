package com.stayease.hotelservice.dto.request;

import com.stayease.hotelservice.entity.RoomStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RoomRequest(

        @NotBlank(message = "Room number is required")
        @Size(max = 20, message = "Room number cannot exceed 20 characters")
        String roomNumber,

        @Size(max = 150, message = "Room name cannot exceed 150 characters")
        String name,

        Integer floor,

        @Positive(message = "Area must be greater than zero")
        Integer sizeSqm,

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,

        RoomStatus status,

        @NotNull(message = "Room type ID is required")
        @Positive(message = "Room type ID must be positive")
        Long roomTypeId,

        List<String> amenities,

        List<String> imageUrls

) {
}
