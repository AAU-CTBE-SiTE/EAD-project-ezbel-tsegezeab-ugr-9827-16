package com.stayease.authservice.dto;

import com.stayease.authservice.entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateStaffRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Please provide a valid email")
        @Size(max = 150)
        String email,

        @Size(max = 30)
        String phone,

        @NotNull(message = "Role is required")
        UserRole role,

        @Size(max = 100)
        String department,

        @Size(max = 100)
        String jobTitle,

        @NotBlank(message = "Temporary password is required")
        @Size(min = 8, max = 72, message = "Password must contain between 8 and 72 characters")
        String temporaryPassword
) {
}
