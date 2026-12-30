package com.stayease.authservice.controller;

import com.stayease.authservice.dto.CreateStaffRequest;
import com.stayease.authservice.dto.StaffResponse;
import com.stayease.authservice.dto.UpdateStaffRequest;
import com.stayease.authservice.dto.UpdateStaffStatusRequest;
import com.stayease.authservice.entity.UserRole;
import com.stayease.authservice.service.StaffService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/staff")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public ResponseEntity<Page<StaffResponse>> listStaff(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 9, sort = "fullName") Pageable pageable
    ) {
        return ResponseEntity.ok(
                staffService.listStaff(search, role, active, pageable)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<StaffResponse> getStaffById(@PathVariable UUID id) {
        return ResponseEntity.ok(staffService.getStaffById(id));
    }

    @PostMapping
    public ResponseEntity<StaffResponse> createStaff(
            @Valid @RequestBody CreateStaffRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(staffService.createStaff(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<StaffResponse> updateStaff(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStaffRequest request,
            @AuthenticationPrincipal UserDetails currentUser
    ) {
        String actorEmail = currentUser != null ? currentUser.getUsername() : null;
        return ResponseEntity.ok(staffService.updateStaff(id, request, actorEmail));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<StaffResponse> setActive(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStaffStatusRequest request,
            @AuthenticationPrincipal UserDetails currentUser
    ) {
        String actorEmail = currentUser != null ? currentUser.getUsername() : null;
        return ResponseEntity.ok(staffService.setActive(id, request.active(), actorEmail));
    }
}
