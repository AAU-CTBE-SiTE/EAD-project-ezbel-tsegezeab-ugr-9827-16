package com.stayease.reservationservice.service;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.dto.response.ReportDtos.DashboardSummaryDto;
import com.stayease.reservationservice.dto.response.RoomResponse;
import com.stayease.reservationservice.dto.response.RoomTypeResponse;
import com.stayease.reservationservice.entity.Reservation;
import com.stayease.reservationservice.enums.ReservationStatus;
import com.stayease.reservationservice.repository.GuestRepository;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.security.AuthenticatedUser;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDate;
import java.util.*;

/**
 * Per-request Spring AI @Tool suite scoped strictly to the authenticated caller's role.
 * Every invocation is recorded in {@link #getToolsCalled()} and {@link #getSourcesUsed()}
 * so the frontend can display transparent tool-call provenance.
 */
public class StayEaseAiTools {

    private final AuthenticatedUser actor;
    private final HotelServiceClient hotelServiceClient;
    private final ReservationRepository reservationRepository;
    private final GuestRepository guestRepository;
    private final ReportService reportService;

    private final List<String> toolsCalled = Collections.synchronizedList(new ArrayList<>());
    private final Set<String> sourcesUsed = Collections.synchronizedSet(new LinkedHashSet<>());

    public StayEaseAiTools(
            AuthenticatedUser actor,
            HotelServiceClient hotelServiceClient,
            ReservationRepository reservationRepository,
            GuestRepository guestRepository,
            ReportService reportService
    ) {
        this.actor = actor;
        this.hotelServiceClient = hotelServiceClient;
        this.reservationRepository = reservationRepository;
        this.guestRepository = guestRepository;
        this.reportService = reportService;
    }

    public List<String> getToolsCalled() {
        return List.copyOf(toolsCalled);
    }

    public List<String> getSourcesUsed() {
        return List.copyOf(sourcesUsed);
    }

    @Tool(description = "Get live StayEase hotel room catalog including room numbers, categories, statuses (AVAILABLE, OCCUPIED, MAINTENANCE, INACTIVE), floors, prices, and room types.")
    public Map<String, Object> getRoomCatalog() {
        toolsCalled.add("getRoomCatalog");
        sourcesUsed.add("Hotel Service Catalog");

        List<RoomTypeResponse> roomTypes = hotelServiceClient.getAllRoomTypes();
        List<RoomResponse> rooms = hotelServiceClient.getAllRooms(200);

        long available = rooms.stream().filter(r -> "AVAILABLE".equalsIgnoreCase(r.status())).count();
        long occupied = rooms.stream().filter(r -> "OCCUPIED".equalsIgnoreCase(r.status())).count();
        long maintenance = rooms.stream().filter(r -> "MAINTENANCE".equalsIgnoreCase(r.status())).count();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRooms", rooms.size());
        result.put("availableRooms", available);
        result.put("occupiedRooms", occupied);
        result.put("maintenanceRooms", maintenance);
        result.put("roomTypes", roomTypes);
        result.put("rooms", rooms.stream().limit(25).toList());
        return result;
    }

    @Tool(description = "Get live StayEase operational hotel metrics: room counts, occupancy rate, pending and confirmed reservation counts, today's check-ins/check-outs, guest count, and monthly revenue (ADMIN only). Staff only.")
    public Map<String, Object> getHotelMetrics() {
        toolsCalled.add("getHotelMetrics");
        if (!actor.isStaff()) {
            return Map.of("error", "Access denied: hotel operational metrics are available to staff only.");
        }
        sourcesUsed.add("Reservation Service Metrics");

        DashboardSummaryDto summary = reportService.getDashboardSummary();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRooms", summary.totalRooms());
        result.put("availableRooms", summary.availableRooms());
        result.put("occupiedRooms", summary.occupiedRooms());
        result.put("maintenanceRooms", summary.maintenanceRooms());
        result.put("occupancyRate", summary.occupancyRate());
        result.put("pendingReservations", summary.pendingReservations());
        result.put("confirmedReservations", summary.confirmedReservations());
        result.put("todaysCheckIns", summary.todaysCheckIns());
        result.put("todaysCheckOuts", summary.todaysCheckOuts());
        result.put("totalRegisteredGuests", guestRepository.count());
        if (actor.isAdmin()) {
            result.put("monthlyRevenue", summary.monthlyRevenue());
            result.put("currency", summary.currency());
        }
        return result;
    }

    @Tool(description = "List reservations scheduled to check in today (PENDING, CONFIRMED, or CHECKED_IN). Staff only.")
    public Map<String, Object> getTodaysCheckIns() {
        toolsCalled.add("getTodaysCheckIns");
        if (!actor.isStaff()) {
            return Map.of("error", "Access denied: today's arrivals list is available to staff only.");
        }
        sourcesUsed.add("Reservation Service Arrivals");

        LocalDate today = LocalDate.now();
        List<Reservation> arrivals = reservationRepository.findByCheckInDateAndStatusIn(
                today,
                List.of(ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN)
        );
        return Map.of(
                "date", today.toString(),
                "count", arrivals.size(),
                "arrivals", arrivals.stream().limit(20).map(this::toSummary).toList()
        );
    }

    @Tool(description = "Get reservations. For ADMIN and RECEPTIONIST, returns recent hotel reservations. For CUSTOMER, returns ONLY the authenticated customer's own personal reservations.")
    public Map<String, Object> getReservationsOverview() {
        toolsCalled.add("getReservationsOverview");
        if (actor.isStaff()) {
            sourcesUsed.add("Reservation Service Records");
            List<Reservation> all = reservationRepository.findAll(PageRequest.of(0, 20)).getContent();
            return Map.of(
                    "scope", "staff",
                    "count", all.size(),
                    "reservations", all.stream().map(this::toSummary).toList()
            );
        }

        sourcesUsed.add("Your Personal Reservations");
        List<Reservation> mine = reservationRepository
                .findByCustomerId(actor.userId(), PageRequest.of(0, 15))
                .getContent();
        return Map.of(
                "scope", "customer_self",
                "count", mine.size(),
                "reservations", mine.stream().map(this::toSummary).toList()
        );
    }

    @Tool(description = "Search reservations by guest name or email. Staff only.")
    public Map<String, Object> searchGuestReservations(
            @ToolParam(description = "Guest full name, partial name, or email address to search") String query
    ) {
        toolsCalled.add("searchGuestReservations");
        if (!actor.isStaff()) {
            return Map.of("error", "Access denied: searching other guests' reservations is available to staff only.");
        }
        if (query == null || query.isBlank()) {
            return Map.of("error", "Search query must not be blank.");
        }
        sourcesUsed.add("Reservation Service Guest Lookup");

        String needle = query.trim().toLowerCase(Locale.ROOT);
        List<Map<String, Object>> matches = reservationRepository.findAll(PageRequest.of(0, 100)).getContent()
                .stream()
                .filter(r -> r.getGuest() != null && (
                        (r.getGuest().getFullName() != null && r.getGuest().getFullName().toLowerCase(Locale.ROOT).contains(needle))
                        || (r.getGuest().getEmail() != null && r.getGuest().getEmail().toLowerCase(Locale.ROOT).contains(needle))
                ))
                .limit(15)
                .map(this::toSummary)
                .toList();

        return Map.of(
                "query", query.trim(),
                "count", matches.size(),
                "reservations", matches
        );
    }

    private Map<String, Object> toSummary(Reservation r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("reference", r.getReservationReference());
        m.put("roomNumber", r.getRoomNumber());
        m.put("roomName", r.getRoomName());
        m.put("status", r.getStatus().name());
        m.put("checkInDate", r.getCheckInDate().toString());
        m.put("checkOutDate", r.getCheckOutDate().toString());
        m.put("totalPrice", r.getTotalPrice());
        m.put("currency", r.getCurrency());
        if (actor.isStaff() && r.getGuest() != null) {
            m.put("guestName", r.getGuest().getFullName());
        }
        return m;
    }
}
