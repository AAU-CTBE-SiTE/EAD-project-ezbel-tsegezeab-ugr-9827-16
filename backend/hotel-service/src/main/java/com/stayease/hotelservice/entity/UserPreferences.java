package com.stayease.hotelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "user_preferences")
public class UserPreferences {

    @Id
    private UUID userId;

    @Column(nullable = false)
    private boolean emailNotifications = true;

    @Column(nullable = false)
    private boolean reservationAlerts = true;

    @Column(nullable = false)
    private boolean dailySummaryReport = false;

    @Column(nullable = false)
    private boolean compactTables = false;

    public UserPreferences() {
    }

    public UserPreferences(UUID userId) {
        this.userId = userId;
    }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }

    public boolean isEmailNotifications() { return emailNotifications; }
    public void setEmailNotifications(boolean emailNotifications) { this.emailNotifications = emailNotifications; }

    public boolean isReservationAlerts() { return reservationAlerts; }
    public void setReservationAlerts(boolean reservationAlerts) { this.reservationAlerts = reservationAlerts; }

    public boolean isDailySummaryReport() { return dailySummaryReport; }
    public void setDailySummaryReport(boolean dailySummaryReport) { this.dailySummaryReport = dailySummaryReport; }

    public boolean isCompactTables() { return compactTables; }
    public void setCompactTables(boolean compactTables) { this.compactTables = compactTables; }
}
