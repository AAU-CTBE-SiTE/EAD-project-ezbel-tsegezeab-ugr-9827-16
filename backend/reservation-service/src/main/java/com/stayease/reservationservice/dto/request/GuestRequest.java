package com.stayease.reservationservice.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GuestRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Please provide a valid email address")
        @Size(max = 150)
        String email,

        @NotBlank(message = "Phone number is required")
        @Size(max = 30)
        String phone,

        @Size(max = 250)
        String address,

        @Size(max = 60)
        String idDocumentNumber,

        @Size(max = 80)
        String nationality,

        @Size(max = 1000)
        String notes
) {
}
