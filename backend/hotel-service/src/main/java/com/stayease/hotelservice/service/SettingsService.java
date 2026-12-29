package com.stayease.hotelservice.service;

import com.stayease.hotelservice.dto.PropertySettingsDto;
import com.stayease.hotelservice.dto.UserPreferencesDto;
import com.stayease.hotelservice.entity.PropertySettings;
import com.stayease.hotelservice.entity.UserPreferences;
import com.stayease.hotelservice.repository.PropertySettingsRepository;
import com.stayease.hotelservice.repository.UserPreferencesRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional
public class SettingsService {

    private static final long SINGLETON_ID = 1L;

    private final PropertySettingsRepository propertySettingsRepository;
    private final UserPreferencesRepository userPreferencesRepository;

    public SettingsService(
            PropertySettingsRepository propertySettingsRepository,
            UserPreferencesRepository userPreferencesRepository
    ) {
        this.propertySettingsRepository = propertySettingsRepository;
        this.userPreferencesRepository = userPreferencesRepository;
    }

    @Transactional(readOnly = true)
    public PropertySettingsDto getPropertySettings() {
        PropertySettings entity = propertySettingsRepository
                .findById(SINGLETON_ID)
                .orElseGet(PropertySettings::new);
        return toPropertyDto(entity);
    }

    @Transactional(readOnly = true)
    public String getDefaultCurrency() {
        return propertySettingsRepository
                .findById(SINGLETON_ID)
                .map(PropertySettings::getCurrency)
                .filter(c -> c != null && !c.isBlank())
                .orElse("USD");
    }

    public PropertySettingsDto updatePropertySettings(PropertySettingsDto dto) {
        PropertySettings entity = propertySettingsRepository
                .findById(SINGLETON_ID)
                .orElseGet(PropertySettings::new);
        entity.setId(SINGLETON_ID);
        entity.setHotelName(safe(dto.hotelName(), "StayEase"));
        entity.setTagline(safe(dto.tagline(), "A Stay to Remember"));
        entity.setDescription(safe(dto.description(), ""));
        entity.setEmail(safe(dto.email(), ""));
        entity.setPhone(safe(dto.phone(), ""));
        entity.setAddress(safe(dto.address(), ""));
        entity.setCity(safe(dto.city(), ""));
        entity.setCountry(safe(dto.country(), ""));
        entity.setCheckInTime(safe(dto.checkInTime(), "14:00"));
        entity.setCheckOutTime(safe(dto.checkOutTime(), "12:00"));
        entity.setCurrency(safe(dto.currency(), "USD").toUpperCase());
        entity.setTimezone(safe(dto.timezone(), "UTC"));

        return toPropertyDto(propertySettingsRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public UserPreferencesDto getUserPreferences(UUID userId) {
        UserPreferences prefs = userPreferencesRepository
                .findById(userId)
                .orElseGet(() -> new UserPreferences(userId));
        return toPreferencesDto(prefs);
    }

    public UserPreferencesDto updateUserPreferences(UUID userId, UserPreferencesDto dto) {
        UserPreferences prefs = userPreferencesRepository
                .findById(userId)
                .orElseGet(() -> new UserPreferences(userId));
        prefs.setUserId(userId);
        prefs.setEmailNotifications(dto.emailNotifications());
        prefs.setReservationAlerts(dto.reservationAlerts());
        prefs.setDailySummaryReport(dto.dailySummaryReport());
        prefs.setCompactTables(dto.compactTables());

        return toPreferencesDto(userPreferencesRepository.save(prefs));
    }

    private String safe(String value, String fallback) {
        return value == null ? fallback : value.trim();
    }

    private PropertySettingsDto toPropertyDto(PropertySettings entity) {
        return new PropertySettingsDto(
                entity.getHotelName(),
                entity.getTagline(),
                entity.getDescription(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getAddress(),
                entity.getCity(),
                entity.getCountry(),
                entity.getCheckInTime(),
                entity.getCheckOutTime(),
                entity.getCurrency(),
                entity.getTimezone()
        );
    }

    private UserPreferencesDto toPreferencesDto(UserPreferences entity) {
        return new UserPreferencesDto(
                entity.isEmailNotifications(),
                entity.isReservationAlerts(),
                entity.isDailySummaryReport(),
                entity.isCompactTables()
        );
    }
}
