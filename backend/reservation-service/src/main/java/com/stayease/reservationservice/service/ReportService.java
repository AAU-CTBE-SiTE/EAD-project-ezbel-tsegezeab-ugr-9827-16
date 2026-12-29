package com.stayease.reservationservice.service;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.dto.response.ReportDtos.*;
import com.stayease.reservationservice.dto.response.RoomResponse;
import com.stayease.reservationservice.entity.Reservation;
import com.stayease.reservationservice.enums.ReservationStatus;
import com.stayease.reservationservice.repository.ReservationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final ReservationRepository reservationRepository;
    private final HotelServiceClient hotelServiceClient;

    public ReportService(
            ReservationRepository reservationRepository,
            HotelServiceClient hotelServiceClient
    ) {
        this.reservationRepository = reservationRepository;
        this.hotelServiceClient = hotelServiceClient;
    }

    public DashboardSummaryDto getDashboardSummary() {
        List<RoomResponse> rooms = safeGetAllRooms();
        long totalRooms = rooms.size();
        long availableRooms = rooms.stream()
                .filter(r -> "AVAILABLE".equalsIgnoreCase(r.status()))
                .count();
        long maintenanceRooms = rooms.stream()
                .filter(r -> "MAINTENANCE".equalsIgnoreCase(r.status()))
                .count();

        long checkedInCount = reservationRepository.countByStatus(ReservationStatus.CHECKED_IN);
        long explicitlyOccupied = rooms.stream()
                .filter(r -> "OCCUPIED".equalsIgnoreCase(r.status()))
                .count();
        long occupiedRooms = Math.max(explicitlyOccupied, checkedInCount);

        long pendingReservations = reservationRepository.countByStatus(ReservationStatus.PENDING);
        long confirmedReservations = reservationRepository.countByStatus(ReservationStatus.CONFIRMED);

        LocalDate today = LocalDate.now();
        long todaysCheckIns = reservationRepository.countByCheckInDateAndStatusIn(
                today,
                List.of(ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN)
        );
        long todaysCheckOuts = reservationRepository.countByCheckOutDateAndStatusIn(
                today,
                List.of(ReservationStatus.CHECKED_IN, ReservationStatus.CHECKED_OUT)
        );

        double occupancyRate = totalRooms > 0
                ? Math.min(100.0, Math.round((occupiedRooms * 1000.0) / totalRooms) / 10.0)
                : 0.0;

        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());
        BigDecimal monthlyRevenue = reservationRepository.sumRevenueBetween(monthStart, monthEnd);
        String currency = hotelServiceClient.getDefaultCurrency();

        return new DashboardSummaryDto(
                totalRooms,
                availableRooms,
                occupiedRooms,
                maintenanceRooms,
                pendingReservations,
                confirmedReservations,
                todaysCheckIns,
                todaysCheckOuts,
                occupancyRate,
                monthlyRevenue != null ? monthlyRevenue : BigDecimal.ZERO,
                currency
        );
    }

    public AnalyticsReportDto getAnalytics(LocalDate from, LocalDate to) {
        if (to.isBefore(from)) {
            throw new IllegalArgumentException("End date 'to' must be on or after start date 'from'.");
        }

        List<RoomResponse> rooms = safeGetAllRooms();
        List<Reservation> rangeReservations = reservationRepository.findAllInDateRange(from, to);
        String currency = hotelServiceClient.getDefaultCurrency();

        long totalReservations = rangeReservations.size();
        BigDecimal totalRevenue = BigDecimal.ZERO;
        long billableCount = 0;

        Map<LocalDate, BigDecimal> revenueByDate = new TreeMap<>();
        Map<LocalDate, Long> countByDate = new TreeMap<>();
        Map<String, Long> categoryBookings = new LinkedHashMap<>();
        Map<String, BigDecimal> categoryRevenue = new LinkedHashMap<>();
        Map<ReservationStatus, Long> statusCounts = new EnumMap<>(ReservationStatus.class);

        for (ReservationStatus st : ReservationStatus.values()) {
            statusCounts.put(st, 0L);
        }

        for (Reservation r : rangeReservations) {
            statusCounts.merge(r.getStatus(), 1L, Long::sum);

            if (r.getStatus() != ReservationStatus.CANCELLED) {
                BigDecimal amount = r.getTotalPrice() != null ? r.getTotalPrice() : BigDecimal.ZERO;
                totalRevenue = totalRevenue.add(amount);
                billableCount++;

                revenueByDate.merge(r.getCheckInDate(), amount, BigDecimal::add);
                countByDate.merge(r.getCheckInDate(), 1L, Long::sum);

                String cat = normalizeCategory(r.getRoomCategory());
                categoryBookings.merge(cat, 1L, Long::sum);
                categoryRevenue.merge(cat, amount, BigDecimal::add);
            }
        }

        BigDecimal averageDailyRate = billableCount > 0
                ? totalRevenue.divide(BigDecimal.valueOf(billableCount), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<RevenueTrendPointDto> trends = new ArrayList<>();
        for (Map.Entry<LocalDate, BigDecimal> entry : revenueByDate.entrySet()) {
            trends.add(new RevenueTrendPointDto(
                    entry.getKey(),
                    entry.getValue(),
                    countByDate.getOrDefault(entry.getKey(), 0L)
            ));
        }

        Map<String, Long> totalRoomsByCategory = new LinkedHashMap<>();
        for (RoomResponse room : rooms) {
            totalRoomsByCategory.merge(normalizeCategory(room.category()), 1L, Long::sum);
        }

        Set<String> allCategories = new LinkedHashSet<>();
        allCategories.addAll(totalRoomsByCategory.keySet());
        allCategories.addAll(categoryBookings.keySet());

        List<CategoryPerformanceDto> categoryPerformance = new ArrayList<>();
        for (String cat : allCategories) {
            long bookings = categoryBookings.getOrDefault(cat, 0L);
            BigDecimal rev = categoryRevenue.getOrDefault(cat, BigDecimal.ZERO);
            long catRooms = totalRoomsByCategory.getOrDefault(cat, 0L);
            double catOccupancy = (catRooms > 0 && bookings > 0)
                    ? Math.min(100.0, (bookings * 100.0) / catRooms)
                    : 0.0;
            categoryPerformance.add(new CategoryPerformanceDto(cat, bookings, rev, catOccupancy));
        }

        List<StatusDistributionDto> statusDistribution = new ArrayList<>();
        for (ReservationStatus st : ReservationStatus.values()) {
            long count = statusCounts.getOrDefault(st, 0L);
            double pct = totalReservations > 0 ? (count * 100.0) / totalReservations : 0.0;
            statusDistribution.add(new StatusDistributionDto(st.name(), count, pct));
        }

        long totalRooms = rooms.size();
        long checkedInNow = reservationRepository.countByStatus(ReservationStatus.CHECKED_IN);
        double occupancyRate = totalRooms > 0
                ? Math.min(100.0, (checkedInNow * 100.0) / totalRooms)
                : 0.0;

        return new AnalyticsReportDto(
                from,
                to,
                currency,
                occupancyRate,
                totalRevenue,
                totalReservations,
                averageDailyRate,
                trends,
                categoryPerformance,
                statusDistribution
        );
    }

    private List<RoomResponse> safeGetAllRooms() {
        try {
            return hotelServiceClient.getAllRooms(500);
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private String normalizeCategory(String raw) {
        if (raw == null || raw.isBlank()) return "SINGLE";
        String upper = raw.toUpperCase(Locale.ROOT);
        if (upper.equals("SINGLE") || upper.equals("DOUBLE") || upper.equals("DELUXE") || upper.equals("SUITE")) {
            return upper;
        }
        return "SINGLE";
    }
}
