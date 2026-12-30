package com.stayease.hotelservice.repository;

import com.stayease.hotelservice.entity.RoomImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface RoomImageRepository extends JpaRepository<RoomImage, UUID> {
}
