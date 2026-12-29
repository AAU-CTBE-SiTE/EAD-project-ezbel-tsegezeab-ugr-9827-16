package com.stayease.hotelservice.repository;

import com.stayease.hotelservice.entity.PropertySettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PropertySettingsRepository extends JpaRepository<PropertySettings, Long> {
}
