package com.stayease.hotelservice.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record RoomTypeRequest(

        @NotBlank(message = "Room type name is required")
        @Size(max = 100, message = "Name cannot exceed 100 characters")
        String name,

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,

        @NotNull(message = "Maximum occupancy is required")
        @Min(value = 1, message = "Maximum occupancy must be at least 1")
        Integer maxOccupancy,

        @NotNull(message = "Base price is required")
        @DecimalMin(value = "0.0", inclusive = false,
                message = "Base price must be greater than zero")
        BigDecimal basePrice

) {
}