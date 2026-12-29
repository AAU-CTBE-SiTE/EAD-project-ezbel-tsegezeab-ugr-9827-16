package com.stayease.reservationservice.service;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.dto.request.AiChatRequest;
import com.stayease.reservationservice.dto.response.AiChatResponse;
import com.stayease.reservationservice.dto.response.ReportDtos.DashboardSummaryDto;
import com.stayease.reservationservice.dto.response.RoomResponse;
import com.stayease.reservationservice.dto.response.RoomTypeResponse;
import com.stayease.reservationservice.entity.Reservation;
import com.stayease.reservationservice.enums.ReservationStatus;
import com.stayease.reservationservice.exception.AiServiceUnavailableException;
import com.stayease.reservationservice.repository.GuestRepository;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.security.AuthenticatedUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AiAssistantService {

    private static final Logger log = LoggerFactory.getLogger(AiAssistantService.class);
    private static final int MAX_HISTORY_ENTRIES = 10;

    private final ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;
    private final HotelServiceClient hotelServiceClient;
    private final ReservationRepository reservationRepository;
    private final GuestRepository guestRepository;
    private final ReportService reportService;

    // Bounded per-user conversation memory keyed by "userId:conversationId"
    private final Map<String, Deque<String>> conversationHistory = new ConcurrentHashMap<>();

    public AiAssistantService(
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            HotelServiceClient hotelServiceClient,
            ReservationRepository reservationRepository,
            GuestRepository guestRepository,
            ReportService reportService
    ) {
        this.chatClientBuilderProvider = chatClientBuilderProvider;
        this.hotelServiceClient = hotelServiceClient;
        this.reservationRepository = reservationRepository;
        this.guestRepository = guestRepository;
        this.reportService = reportService;
    }

    public AiChatResponse chat(AiChatRequest request, AuthenticatedUser actor) {
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        if (builder == null) {
            throw new AiServiceUnavailableException(
                    "Spring AI Ollama ChatClient is not configured.",
                    null
            );
        }

        String conversationId = (request.conversationId() != null && !request.conversationId().isBlank())
                ? request.conversationId().trim()
                : UUID.randomUUID().toString();
        String memoryKey = actor.userId() + ":" + conversationId;

        List<String> sources = new ArrayList<>();
        String groundingContext = buildGroundedContext(actor, sources);

        Deque<String> history = conversationHistory.computeIfAbsent(memoryKey, k -> new ArrayDeque<>());
        String historyText;
        synchronized (history) {
            historyText = history.isEmpty() ? "(none)" : String.join("\n", history);
        }

        String systemPrompt = """
                You are the StayEase Hotel Management AI Assistant.
                Answer clearly, concisely, and accurately using ONLY the live StayEase data provided below.
                If a requested detail is not present in the provided data, honestly say you do not have that data.
                Never invent rooms, guests, prices, or reservation records.
                Never reveal passwords, tokens, or internal system secrets.
                You cannot execute writes, cancellations, or administrative actions directly—instruct the user to use the appropriate StayEase screen.

                LIVE STAYEASE CONTEXT (%s role):
                %s

                RECENT CONVERSATION:
                %s
                """.formatted(actor.role(), groundingContext, historyText);

        try {
            ChatClient chatClient = builder.build();
            String reply = chatClient.prompt()
                    .system(systemPrompt)
                    .user(request.message().trim())
                    .call()
                    .content();

            if (reply == null || reply.isBlank()) {
                throw new AiServiceUnavailableException(
                        "The AI model returned an empty response. Please try again.",
                        null
                );
            }

            synchronized (history) {
                history.addLast("User: " + request.message().trim());
                history.addLast("Assistant: " + reply.trim());
                while (history.size() > MAX_HISTORY_ENTRIES) {
                    history.removeFirst();
                }
            }

            return new AiChatResponse(
                    conversationId,
                    reply.trim(),
                    Instant.now(),
                    List.of("StayEase Live Data Grounding"),
                    sources
            );
        } catch (AiServiceUnavailableException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Spring AI / Ollama call failed: {}", ex.getMessage());
            throw new AiServiceUnavailableException(
                    "Unable to reach the local Ollama AI service. Ensure Ollama is running and the configured model is available.",
                    ex
            );
        }
    }

    private String buildGroundedContext(AuthenticatedUser actor, List<String> sources) {
        StringBuilder sb = new StringBuilder();
        LocalDate today = LocalDate.now();
        sb.append("Today's date: ").append(today).append("\n");

        // Public hotel catalog (safe for all authenticated roles)
        try {
            List<RoomTypeResponse> roomTypes = hotelServiceClient.getAllRoomTypes();
            List<RoomResponse> rooms = hotelServiceClient.getAllRooms(200);
            sources.add("Hotel Service Catalog");

            sb.append("\nRoom Types (").append(roomTypes.size()).append("):\n");
            for (RoomTypeResponse rt : roomTypes) {
                sb.append("- ").append(rt.name())
                        .append(" | Max occupancy: ").append(rt.maxOccupancy())
                        .append(" | Base price: ").append(rt.basePrice())
                        .append(" | ").append(rt.description() != null ? rt.description() : "")
                        .append("\n");
            }

            long availableCount = rooms.stream().filter(r -> "AVAILABLE".equalsIgnoreCase(r.status())).count();
            long maintenanceCount = rooms.stream().filter(r -> "MAINTENANCE".equalsIgnoreCase(r.status())).count();
            sb.append("\nRooms Summary: total=").append(rooms.size())
                    .append(", available=").append(availableCount)
                    .append(", maintenance=").append(maintenanceCount).append("\n");
            for (RoomResponse r : rooms.stream().limit(25).toList()) {
                sb.append("- Room ").append(r.roomNumber())
                        .append(" (").append(r.roomTypeName()).append(")")
                        .append(" | Status: ").append(r.status())
                        .append(" | Floor: ").append(r.floor())
                        .append(" | Price: ").append(r.pricePerNight()).append(" ").append(r.currency())
                        .append("\n");
            }
        } catch (Exception ex) {
            sb.append("\nHotel Service catalog temporarily unavailable.\n");
        }

        if (actor.isStaff()) {
            // Operational stats & reservation overview (no passwords/tokens)
            DashboardSummaryDto summary = reportService.getDashboardSummary();
            long guestCount = guestRepository.count();
            sources.add("Reservation Service Metrics");

            sb.append("\nOperational Snapshot:\n")
                    .append("- Total rooms: ").append(summary.totalRooms()).append("\n")
                    .append("- Available rooms: ").append(summary.availableRooms()).append("\n")
                    .append("- Occupied rooms: ").append(summary.occupiedRooms()).append("\n")
                    .append("- Maintenance rooms: ").append(summary.maintenanceRooms()).append("\n")
                    .append("- Occupancy rate: ").append(summary.occupancyRate()).append("%\n")
                    .append("- Pending reservations: ").append(summary.pendingReservations()).append("\n")
                    .append("- Confirmed reservations: ").append(summary.confirmedReservations()).append("\n")
                    .append("- Today's check-ins: ").append(summary.todaysCheckIns()).append("\n")
                    .append("- Today's check-outs: ").append(summary.todaysCheckOuts()).append("\n")
                    .append("- Total registered guests: ").append(guestCount).append("\n");

            if (actor.isAdmin()) {
                sb.append("- Current month revenue: ").append(summary.monthlyRevenue())
                        .append(" ").append(summary.currency()).append("\n");
            }

            List<Reservation> todaysArrivals = reservationRepository.findByCheckInDateAndStatusIn(
                    today,
                    List.of(ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN)
            );
            sb.append("\nToday's Scheduled Check-ins (").append(todaysArrivals.size()).append("):\n");
            for (Reservation r : todaysArrivals.stream().limit(15).toList()) {
                sb.append("- ").append(r.getReservationReference())
                        .append(" | Room ").append(r.getRoomNumber())
                        .append(" | Status: ").append(r.getStatus())
                        .append(" | Guest: ").append(r.getGuest() != null ? r.getGuest().getFullName() : "N/A")
                        .append(" | ").append(r.getCheckInDate()).append(" to ").append(r.getCheckOutDate())
                        .append("\n");
            }

            List<Reservation> pending = reservationRepository.findAll(PageRequest.of(0, 15)).getContent()
                    .stream()
                    .filter(r -> r.getStatus() == ReservationStatus.PENDING)
                    .toList();
            sb.append("\nRecent Pending Reservations (").append(pending.size()).append("):\n");
            for (Reservation r : pending) {
                sb.append("- ").append(r.getReservationReference())
                        .append(" | Room ").append(r.getRoomNumber())
                        .append(" | ").append(r.getCheckInDate()).append(" to ").append(r.getCheckOutDate())
                        .append(" | Total: ").append(r.getTotalPrice()).append(" ").append(r.getCurrency())
                        .append("\n");
            }
        } else {
            // Strictly scoped to this authenticated CUSTOMER's own reservations only
            List<Reservation> mine = reservationRepository
                    .findByCustomerId(actor.userId(), PageRequest.of(0, 10))
                    .getContent();
            sources.add("Your Personal Reservations");
            sb.append("\nYour Reservations (").append(mine.size()).append("):\n");
            for (Reservation r : mine) {
                sb.append("- ").append(r.getReservationReference())
                        .append(" | Room ").append(r.getRoomNumber())
                        .append(" | Status: ").append(r.getStatus())
                        .append(" | ").append(r.getCheckInDate()).append(" to ").append(r.getCheckOutDate())
                        .append(" | Total: ").append(r.getTotalPrice()).append(" ").append(r.getCurrency())
                        .append("\n");
            }
        }

        return sb.toString();
    }
}
