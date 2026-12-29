package com.stayease.hotelservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PropertySettingsDto(
        @NotBlank(message = "Hotel name is required")
        @Size(max = 150)
        String hotelName,
        @Size(max = 150)
        String tagline,
        @Size(max = 1000)
        String description,
        @NotBlank(message = "Contact email is required")
        @Email(message = "Enter a valid contact email")
        @Size(max = 150)
        String email,
        @Size(max = 40)
        String phone,
        @Size(max = 250)
        String address,
        @Size(max = 100)
        String city,
        @Size(max = 100)
        String country,
        @Size(max = 10)
        String checkInTime,
        @Size(max = 10)
        String checkOutTime,
        @Size(max = 10)
        String currency,
        @Size(max = 64)
        String timezone
) {
}
