package com.stayease.reservationservice.security;

import java.util.UUID;

public record AuthenticatedUser(
        UUID userId,
        String email,
        String fullName,
        String role
) {
    public boolean isStaff() {
        return "ADMIN".equals(role) || "RECEPTIONIST".equals(role);
    }

    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }

    public boolean isCustomer() {
        return "CUSTOMER".equals(role);
    }
}
