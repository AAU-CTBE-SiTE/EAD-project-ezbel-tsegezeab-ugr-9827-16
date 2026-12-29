package com.stayease.authservice.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateStaffStatusRequest(
        @NotNull(message = "Active status is required")
        Boolean active
) {
}
