package com.stayease.hotelservice.controller;

import com.stayease.hotelservice.dto.PropertySettingsDto;
import com.stayease.hotelservice.dto.UserPreferencesDto;
import com.stayease.hotelservice.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping("/property")
    public ResponseEntity<PropertySettingsDto> getProperty() {
        return ResponseEntity.ok(settingsService.getPropertySettings());
    }

    @PutMapping("/property")
    public ResponseEntity<PropertySettingsDto> updateProperty(
            @Valid @RequestBody PropertySettingsDto request
    ) {
        return ResponseEntity.ok(settingsService.updatePropertySettings(request));
    }

    @GetMapping("/preferences")
    public ResponseEntity<UserPreferencesDto> getPreferences(Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        return ResponseEntity.ok(settingsService.getUserPreferences(userId));
    }

    @PutMapping("/preferences")
    public ResponseEntity<UserPreferencesDto> updatePreferences(
            Principal principal,
            @RequestBody UserPreferencesDto request
    ) {
        UUID userId = UUID.fromString(principal.getName());
        return ResponseEntity.ok(settingsService.updateUserPreferences(userId, request));
    }
}
