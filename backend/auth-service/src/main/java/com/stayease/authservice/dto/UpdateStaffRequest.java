package com.stayease.authservice.dto;

import com.stayease.authservice.entity.UserRole;
import jakarta.validation.constraints.Size;

public record UpdateStaffRequest(
        @Size(max = 150)
        String fullName,

        @Size(max = 20)
        String phone,

        UserRole role,

        @Size(max = 100)
        String department,

        @Size(max = 100)
        String jobTitle,

        Boolean active
) {
}
