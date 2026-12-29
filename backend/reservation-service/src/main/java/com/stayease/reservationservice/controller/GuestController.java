package com.stayease.reservationservice.controller;

import com.stayease.reservationservice.dto.request.GuestRequest;
import com.stayease.reservationservice.dto.response.GuestResponse;
import com.stayease.reservationservice.dto.response.ReservationResponse;
import com.stayease.reservationservice.service.GuestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/guests")
public class GuestController {

    private final GuestService guestService;

    public GuestController(GuestService guestService) {
        this.guestService = guestService;
    }

    @GetMapping
    public ResponseEntity<Page<GuestResponse>> listGuests(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 10, sort = "fullName") Pageable pageable
    ) {
        return ResponseEntity.ok(guestService.listGuests(search, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<GuestResponse> getGuestById(@PathVariable UUID id) {
        return ResponseEntity.ok(guestService.getGuestById(id));
    }

    @GetMapping("/{id}/reservations")
    public ResponseEntity<Page<ReservationResponse>> getGuestReservations(
            @PathVariable UUID id,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(guestService.getGuestReservations(id, pageable));
    }

    @PostMapping
    public ResponseEntity<GuestResponse> createGuest(
            @Valid @RequestBody GuestRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(guestService.createGuest(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<GuestResponse> updateGuest(
            @PathVariable UUID id,
            @Valid @RequestBody GuestRequest request
    ) {
        return ResponseEntity.ok(guestService.updateGuest(id, request));
    }
}
