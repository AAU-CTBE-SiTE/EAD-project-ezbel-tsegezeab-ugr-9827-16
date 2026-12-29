package com.stayease.reservationservice.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ReportDtos() {

    public record DashboardSummaryDto(
            long totalRooms,
            long availableRooms,
            long occupiedRooms,
            long maintenanceRooms,
            long pendingReservations,
            long confirmedReservations,
            long todaysCheckIns,
            long todaysCheckOuts,
            double occupancyRate,
            BigDecimal monthlyRevenue,
            String currency
    ) {}

    public record RevenueTrendPointDto(
            LocalDate date,
            BigDecimal revenue,
            long bookingsCount
    ) {}

    public record CategoryPerformanceDto(
            String category,
            long bookingsCount,
            BigDecimal revenue,
            double occupancyRate
    ) {}

    public record StatusDistributionDto(
            String status,
            long count,
            double percentage
    ) {}

    public record AnalyticsReportDto(
            LocalDate from,
            LocalDate to,
            String currency,
            double occupancyRate,
            BigDecimal totalRevenue,
            long totalReservations,
            BigDecimal averageDailyRate,
            List<RevenueTrendPointDto> revenueTrends,
            List<CategoryPerformanceDto> categoryPerformance,
            List<StatusDistributionDto> statusDistribution
    ) {}
}
