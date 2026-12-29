package com.stayease.hotelservice.repository;

import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface RoomRepository
        extends JpaRepository<Room, Long>, JpaSpecificationExecutor<Room> {

    Optional<Room> findByRoomNumberIgnoreCase(String roomNumber);

    boolean existsByRoomNumberIgnoreCase(String roomNumber);

    boolean existsByRoomTypeId(Long roomTypeId);

    Page<Room> findByStatus(RoomStatus status, Pageable pageable);

    Page<Room> findByRoomTypeId(Long roomTypeId, Pageable pageable);

    Page<Room> findByStatusAndRoomTypeId(
            RoomStatus status,
            Long roomTypeId,
            Pageable pageable
    );

    List<Room> findByRoomTypeId(Long roomTypeId);
}
