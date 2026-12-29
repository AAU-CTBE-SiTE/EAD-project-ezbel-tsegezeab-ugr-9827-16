package com.stayease.authservice.dto;

import com.stayease.authservice.entity.UserRole;
import java.time.LocalDateTime;
import java.util.UUID;

public record StaffResponse(
        UUID id,
        String fullName,
        String email,
        String phone,
        UserRole role,
        boolean active,
        String department,
        String jobTitle,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
