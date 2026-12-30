package com.stayease.reservationservice.controller;

import com.stayease.reservationservice.dto.request.CreateReservationRequest;
import com.stayease.reservationservice.dto.request.UpdateReservationRequest;
import com.stayease.reservationservice.dto.request.UpdateReservationStatusRequest;
import com.stayease.reservationservice.dto.response.ReservationResponse;
import com.stayease.reservationservice.enums.ReservationStatus;
import com.stayease.reservationservice.security.AuthenticatedUser;
import com.stayease.reservationservice.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    public ResponseEntity<ReservationResponse> createReservation(
            @Valid @RequestBody CreateReservationRequest request,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(reservationService.createReservation(request, actor));
    }

    @GetMapping
    public ResponseEntity<Page<ReservationResponse>> getAllReservations(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ReservationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInTo,
            @RequestParam(required = false) UUID guestId,
            @RequestParam(required = false) Long roomId,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(
                reservationService.filterReservations(search, status, checkInFrom, checkInTo, guestId, roomId, pageable)
        );
    }

    @GetMapping({"/me", "/my"})
    public ResponseEntity<Page<ReservationResponse>> getMyReservations(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @RequestParam(required = false) ReservationStatus status,
            @PageableDefault(size = 8, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(
                reservationService.getCustomerReservations(actor.userId(), status, pageable)
        );
    }

    @GetMapping("/unavailable-rooms")
    public ResponseEntity<List<Long>> getUnavailableRooms(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOutDate
    ) {
        return ResponseEntity.ok(
                reservationService.getUnavailableRoomIds(checkInDate, checkOutDate)
        );
    }

    @GetMapping("/rooms/{roomId}/active-stay")
    public ResponseEntity<java.util.Map<String, Boolean>> hasActiveStayForRoom(
            @PathVariable Long roomId
    ) {
        return ResponseEntity.ok(
                java.util.Map.of("hasActiveStay", reservationService.hasActiveStayForRoom(roomId))
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponse> getReservationById(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity.ok(reservationService.getReservationById(id, actor));
    }

    @GetMapping("/reference/{reference}")
    public ResponseEntity<ReservationResponse> getReservationByReference(
            @PathVariable String reference,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity.ok(reservationService.getReservationByReference(reference, actor));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReservationResponse> updateReservation(
            @PathVariable Long id,
            @Valid @RequestBody UpdateReservationRequest request
    ) {
        return ResponseEntity.ok(reservationService.updateReservation(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ReservationResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateReservationStatusRequest request,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity.ok(
                reservationService.updateStatus(id, request.status(), request.reason(), actor)
        );
    }

    @PatchMapping("/{id}/confirm")
    public ResponseEntity<ReservationResponse> confirmReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity.ok(reservationService.confirmReservation(id, actor));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ReservationResponse> cancelReservation(
            @PathVariable Long id,
            @RequestBody(required = false) UpdateReservationStatusRequest body,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        String reason = body != null ? body.reason() : null;
        return ResponseEntity.ok(reservationService.cancelReservation(id, reason, actor));
    }

    @PatchMapping("/{id}/check-in")
    public ResponseEntity<ReservationResponse> checkInReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity.ok(reservationService.checkInReservation(id, actor));
    }

    @PatchMapping("/{id}/check-out")
    public ResponseEntity<ReservationResponse> checkOutReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return ResponseEntity.ok(reservationService.checkOutReservation(id, actor));
    }
}
